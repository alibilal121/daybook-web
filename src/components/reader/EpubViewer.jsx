import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { strFromU8, unzipSync } from 'fflate';
import DOMPurify from 'dompurify';
import { useLibText, fill } from '../../pages/library/libHelpers';

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
const parse = (text, type) => new DOMParser().parseFromString(text, type);
const dirOf = (p) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
function resolve(base, href) {
  const out = [];
  for (const part of (base + decodeURIComponent(href.split('#')[0])).split('/')) {
    if (part === '..') out.pop(); else if (part && part !== '.') out.push(part);
  }
  return out.join('/');
}

/** Opens an EPUB in the reader's own typography: publisher styles are dropped, the text is sanitised, images are kept. */
function openEpub(bytes) {
  const files = unzipSync(new Uint8Array(bytes));
  const container = parse(strFromU8(files['META-INF/container.xml']), 'application/xml');
  const opfPath = container.querySelector('rootfile')?.getAttribute('full-path');
  if (!opfPath || !files[opfPath]) throw new Error('no opf');
  const base = dirOf(opfPath);
  const opf = parse(strFromU8(files[opfPath]), 'application/xml');
  const manifest = {};
  opf.querySelectorAll('manifest > item').forEach((it) => { manifest[it.getAttribute('id')] = { href: it.getAttribute('href'), type: it.getAttribute('media-type'), props: it.getAttribute('properties') || '' }; });
  const spine = [...opf.querySelectorAll('spine > itemref')].map((r) => manifest[r.getAttribute('idref')]).filter((m) => m && /x?html/.test(m.type || '')).map((m) => resolve(base, m.href));
  if (!spine.length) throw new Error('empty spine');

  // table of contents: EPUB 3 nav document, else the NCX
  const toc = [];
  const add = (label, href) => { const p = href ? resolve(base, href) : null; const idx = p ? spine.indexOf(p) : -1; if (label && idx >= 0) toc.push({ label: label.replace(/\s+/g, ' ').trim(), idx }); };
  const nav = Object.values(manifest).find((m) => m.props.split(/\s+/).includes('nav'));
  if (nav && files[resolve(base, nav.href)]) {
    const navDoc = parse(strFromU8(files[resolve(base, nav.href)]), 'text/html');
    const navEl = [...navDoc.querySelectorAll('nav')].find((n) => (n.getAttribute('epub:type') || '').includes('toc')) || navDoc.querySelector('nav');
    const navBase = dirOf(resolve(base, nav.href));
    navEl?.querySelectorAll('a[href]').forEach((a) => { const p = resolve(navBase, a.getAttribute('href')); const idx = spine.indexOf(p); if (idx >= 0) toc.push({ label: a.textContent.replace(/\s+/g, ' ').trim(), idx }); });
  } else {
    const ncx = Object.values(manifest).find((m) => m.type === 'application/x-dtbncx+xml');
    if (ncx && files[resolve(base, ncx.href)]) {
      const doc = parse(strFromU8(files[resolve(base, ncx.href)]), 'application/xml');
      doc.querySelectorAll('navPoint').forEach((np) => add(np.querySelector('navLabel > text')?.textContent, np.querySelector('content')?.getAttribute('src')));
    }
  }
  return { files, spine, toc: toc.length ? toc : spine.map((_, i) => ({ label: String(i + 1), idx: i })) };
}

function chapterHtml(book, idx) {
  const path = book.spine[idx];
  const doc = parse(strFromU8(book.files[path]), 'text/html');
  const dir = dirOf(path);
  // remember which image file each <img> wants, then drop src (resolved to a blob after sanitising)
  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:)/i.test(src)) { img.setAttribute('data-epub-src', resolve(dir, src)); }
    img.removeAttribute('src'); img.removeAttribute('srcset');
  });
  doc.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (/^(https?:|mailto:)/i.test(href)) { a.setAttribute('data-epub-ext', href); }
    else if (href.startsWith('#')) { a.setAttribute('data-epub-frag', href.slice(1)); }
    else { a.setAttribute('data-epub-int', resolve(dir, href)); a.setAttribute('data-epub-frag', href.split('#')[1] || ''); }
    a.removeAttribute('href');
  });
  return DOMPurify.sanitize(doc.body ? doc.body.innerHTML : '', { FORBID_TAGS: ['style', 'link', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'svg', 'math'], FORBID_ATTR: ['style'], ADD_ATTR: ['data-epub-src', 'data-epub-ext', 'data-epub-frag', 'data-epub-int'] });
}

export default function EpubViewer({ data, scrollerRef, saved, onPosition }) {
  const { q } = useLibText();
  const [book, setBook] = useState(null);
  const [error, setError] = useState(false);
  const [idx, setIdx] = useState(Math.max(0, (saved?.page || 1) - 1));
  const bodyRef = useRef(null);
  const pendingScroll = useRef(saved?.scroll ?? 0);
  const urls = useRef([]);

  useEffect(() => {
    let dead = false;
    try { const b = openEpub(data); if (!dead) { setBook(b); setIdx((i) => Math.min(i, b.spine.length - 1)); } } catch { if (!dead) setError(true); }
    return () => { dead = true; };
  }, [data]);

  const html = useMemo(() => (book ? chapterHtml(book, idx) : ''), [book, idx]);

  // images → blob URLs; external links open safely
  useEffect(() => {
    const root = bodyRef.current; if (!root || !book) return undefined;
    urls.current.forEach((u) => URL.revokeObjectURL(u)); urls.current = [];
    root.querySelectorAll('img[data-epub-src]').forEach((img) => {
      const f = book.files[img.getAttribute('data-epub-src')];
      if (!f) return;
      const url = URL.createObjectURL(new Blob([f], { type: MIME[img.getAttribute('data-epub-src').split('.').pop().toLowerCase()] || 'image/jpeg' }));
      urls.current.push(url); img.src = url; img.loading = 'lazy';
    });
    return () => { urls.current.forEach((u) => URL.revokeObjectURL(u)); urls.current = []; };
  }, [book, html]);

  const scrollToRatio = useCallback((ratio) => {
    const sc = scrollerRef.current; if (!sc) return;
    sc.scrollTop = ratio * Math.max(0, sc.scrollHeight - sc.clientHeight);
  }, [scrollerRef]);

  const emit = useCallback(() => {
    const sc = scrollerRef.current; if (!sc || !book) return;
    const ratio = Math.min(1, sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight));
    onPosition({ page: idx + 1, scroll: Number(ratio.toFixed(4)) }, Math.round(((idx + ratio) / book.spine.length) * 100));
  }, [book, idx, onPosition, scrollerRef]);

  // a new chapter: restore the saved place once, otherwise start at the top
  useEffect(() => {
    if (!book) return;
    const r = pendingScroll.current; pendingScroll.current = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => { scrollToRatio(r); emit(); })); // also records the chapter itself
  }, [book, idx, scrollToRatio, emit]);

  useEffect(() => {
    const sc = scrollerRef.current; if (!sc) return undefined;
    let raf = 0; const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(emit); };
    sc.addEventListener('scroll', on, { passive: true });
    return () => { sc.removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, [emit, scrollerRef]);

  const go = (i) => { if (!book) return; const n = Math.min(Math.max(i, 0), book.spine.length - 1); pendingScroll.current = 0; setIdx(n); };

  const onClick = (e) => {
    const a = e.target.closest('a'); if (!a) return;
    e.preventDefault();
    const ext = a.getAttribute('data-epub-ext');
    if (ext) { window.open(ext, '_blank', 'noopener,noreferrer'); return; }
    const frag = a.getAttribute('data-epub-frag');
    const target = a.getAttribute('data-epub-int');
    const scrollFrag = () => { if (frag) bodyRef.current?.querySelector(`[id="${CSS.escape(frag)}"]`)?.scrollIntoView({ block: 'start' }); };
    if (target) { const i = book.spine.indexOf(target); if (i >= 0 && i !== idx) { go(i); setTimeout(scrollFrag, 120); return; } }
    scrollFrag();
  };

  if (error) return <p className="reader-empty">{q('epubBroken')}</p>;
  if (!book) return <div className="reader-skeleton" aria-busy="true"><div /><div /><div /><div /></div>;

  return (
    <div className="epub-viewer">
      <div className="epub-toolbar">
        <button type="button" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label={q('previous')}><ChevronLeft size={16} className="rtl:rotate-180" /></button>
        <select value={book.toc.reduce((best, t, i) => (t.idx <= idx ? i : best), 0)} onChange={(e) => go(book.toc[Number(e.target.value)].idx)} aria-label={q('epubChapter')}>
          {book.toc.map((t, i) => <option key={i} value={i}>{t.label}</option>)}
        </select>
        <button type="button" onClick={() => go(idx + 1)} disabled={idx >= book.spine.length - 1} aria-label={q('next')}><ChevronRight size={16} className="rtl:rotate-180" /></button>
        <span className="epub-count" dir="ltr">{fill('{i} / {n}', { i: idx + 1, n: book.spine.length })}</span>
      </div>
      <div className="reader-article epub-body" ref={bodyRef} onClick={onClick} dir="auto" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="epub-pager">
        <button type="button" className="reader-btn" onClick={() => go(idx - 1)} disabled={idx === 0}><ChevronLeft size={16} className="rtl:rotate-180" /> {q('previous')}</button>
        <button type="button" className="reader-btn" onClick={() => go(idx + 1)} disabled={idx >= book.spine.length - 1}>{q('next')} <ChevronRight size={16} className="rtl:rotate-180" /></button>
      </div>
    </div>
  );
}
