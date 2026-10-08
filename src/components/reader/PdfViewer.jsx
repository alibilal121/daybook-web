import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus, MoveHorizontal } from 'lucide-react';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useLibText } from '../../pages/library/libHelpers';

const PAGE_GAP = 16;
const MAX_W = 980;

/** PDF reader: continuous pages, lazy rendering, selectable text, zoom, page jump, and it remembers the page. */
export default function PdfViewer({ data, scrollerRef, saved, onPosition }) {
  const { q } = useLibText();
  const hostRef = useRef(null);
  const pdfRef = useRef(null);
  const pagesRef = useRef([]);        // [{ el, w, h, state }]
  const renderedRef = useRef(new Set());
  const [pdfjs, setPdfjs] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(saved?.page || 1);
  const [zoom, setZoom] = useState(saved?.zoom || 1);
  const [fit, setFit] = useState(0);   // width available for a page at zoom 1
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const restored = useRef(false);

  // library + document
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const lib = await import('pdfjs-dist/build/pdf.min.mjs');
        lib.GlobalWorkerOptions.workerSrc = workerUrl;
        const doc = await lib.getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
        if (dead) return;
        pdfRef.current = doc;
        // real size of every page (so the scroll height is right before anything is drawn)
        const sizes = new Array(doc.numPages);
        for (let i = 0; i < doc.numPages; i += 40) {
          await Promise.all(Array.from({ length: Math.min(40, doc.numPages - i) }, async (_, k) => {
            const p = await doc.getPage(i + k + 1); const v = p.getViewport({ scale: 1 });
            sizes[i + k] = { w: v.width, h: v.height };
          }));
        }
        if (dead) return;
        pagesRef.current = sizes.map((s) => ({ ...s, el: null }));
        setPdfjs(lib); setTotal(doc.numPages);
      } catch (e) { if (!dead) setError(e?.name === 'PasswordException' ? 'password' : 'broken'); }
    })();
    return () => { dead = true; pdfRef.current?.destroy?.(); pdfRef.current = null; renderedRef.current.clear(); };
  }, [data]);

  // available width
  useEffect(() => {
    const el = hostRef.current; if (!el) return;
    const measure = () => setFit(Math.min(MAX_W, el.clientWidth));
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [total]);

  const scaleFor = useCallback((i) => (fit * zoom) / pagesRef.current[i].w, [fit, zoom]);

  // draw one page (canvas + selectable text)
  const draw = useCallback(async (i) => {
    const doc = pdfRef.current; const meta = pagesRef.current[i];
    if (!doc || !meta?.el || !fit || meta.drawn === fit * zoom) return;
    meta.drawn = fit * zoom;
    try {
      const p = await doc.getPage(i + 1);
      const scale = scaleFor(i); const v = p.getViewport({ scale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(v.width * dpr); canvas.height = Math.floor(v.height * dpr);
      canvas.style.width = v.width + 'px'; canvas.style.height = v.height + 'px';
      await p.render({ canvasContext: canvas.getContext('2d'), viewport: v, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise;
      const text = document.createElement('div'); text.className = 'pdf-text'; text.style.setProperty('--scale-factor', scale);
      const layer = new pdfjs.TextLayer({ textContentSource: p.streamTextContent(), container: text, viewport: v });
      await layer.render();
      if (pagesRef.current[i].drawn !== fit * zoom) return; // zoom changed meanwhile
      meta.el.replaceChildren(canvas, text);
      renderedRef.current.add(i);
    } catch { meta.drawn = 0; }
  }, [fit, zoom, pdfjs, scaleFor]);

  // draw pages near the screen, free the far ones
  useEffect(() => {
    if (!total || !fit) return;
    const root = scrollerRef.current;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const i = Number(e.target.dataset.i);
        if (e.isIntersecting) draw(i);
        else if (renderedRef.current.has(i)) {
          const m = pagesRef.current[i]; m.el.replaceChildren(); m.drawn = 0; renderedRef.current.delete(i);
        }
      }
    }, { root, rootMargin: '1400px 0px' });
    pagesRef.current.forEach((m) => { if (m.el) { m.drawn = 0; m.el.replaceChildren(); io.observe(m.el); } });
    renderedRef.current.clear();
    return () => io.disconnect();
  }, [total, fit, zoom, draw, scrollerRef]);

  // first layout: jump to the saved page
  useEffect(() => {
    if (!total || !fit || restored.current) return;
    restored.current = true;
    const target = Math.min(Math.max(saved?.page || 1, 1), total);
    requestAnimationFrame(() => { const m = pagesRef.current[target - 1]; if (m?.el && scrollerRef.current) scrollerRef.current.scrollTop = m.el.offsetTop - 12; setReady(true); });
  }, [total, fit, saved, scrollerRef]);

  // which page is on screen
  useEffect(() => {
    const sc = scrollerRef.current; if (!sc || !total) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = sc.scrollTop + sc.clientHeight * 0.35;
        let cur = 1;
        for (let i = 0; i < pagesRef.current.length; i++) { const el = pagesRef.current[i].el; if (el && el.offsetTop <= mid) cur = i + 1; else break; }
        setPage(cur);
        if (ready) onPosition({ page: cur, zoom }, Math.round((cur / total) * 100));
      });
    };
    sc.addEventListener('scroll', onScroll, { passive: true });
    return () => { sc.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [total, zoom, ready, onPosition, scrollerRef]);

  const goTo = (n) => {
    const t = Math.min(Math.max(Math.round(n) || 1, 1), total); const m = pagesRef.current[t - 1];
    if (m?.el && scrollerRef.current) scrollerRef.current.scrollTo({ top: m.el.offsetTop - 12 });
  };
  const changeZoom = (z) => {
    const nz = Math.min(3, Math.max(0.5, Math.round(z * 100) / 100));
    const sc = scrollerRef.current; const keep = page; setZoom(nz);
    requestAnimationFrame(() => requestAnimationFrame(() => { const m = pagesRef.current[keep - 1]; if (m?.el && sc) sc.scrollTop = m.el.offsetTop - 12; }));
  };

  if (error) {
    return <p className="reader-empty">{error === 'password'
      ? q('pdfPassword')
      : q('pdfBroken')}</p>;
  }
  if (!total) return <div className="reader-skeleton" aria-busy="true"><div /><div /><div /><div /></div>;

  return (
    <div className="pdf-viewer" ref={hostRef}>
      <div className="pdf-toolbar" role="toolbar" aria-label={q('pdfControls')}>
        <button type="button" onClick={() => changeZoom(zoom - 0.15)} aria-label={q('zoomOut')} disabled={zoom <= 0.5}><Minus size={16} /></button>
        <span className="pdf-zoom" dir="ltr">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => changeZoom(zoom + 0.15)} aria-label={q('zoomIn')} disabled={zoom >= 3}><Plus size={16} /></button>
        <button type="button" onClick={() => changeZoom(1)} aria-label={q('fitWidth')}><MoveHorizontal size={16} /></button>
        <span className="pdf-sep" />
        <label className="pdf-page-jump" dir="ltr">
          <input type="number" min={1} max={total} value={page} onChange={(e) => setPage(Number(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') goTo(page); }} onBlur={() => goTo(page)} aria-label={q('page')} />
          <span>/ {total}</span>
        </label>
      </div>
      <div className="pdf-pages" style={{ gap: PAGE_GAP }}>
        {pagesRef.current.map((m, i) => (
          <div key={i} data-i={i} ref={(el) => { m.el = el; }} className="pdf-page"
            style={{ width: fit ? fit * zoom : undefined, height: fit ? m.h * (fit * zoom) / m.w : undefined }} />
        ))}
      </div>
    </div>
  );
}
