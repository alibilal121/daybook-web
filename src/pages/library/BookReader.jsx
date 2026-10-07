import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Eye, ListTree, Lock, Type } from 'lucide-react';
import api from '../../api/client';
import ArticleBlocks from '../../components/reader/ArticleBlocks';
import FileViewer from '../../components/reader/FileViewer';
import { useLocale } from '../../contexts/LocaleContext';
import { fileBlockOf, fill, isReadable, pick, useLibText } from './libHelpers';
import '../../components/reader/reader.css';

const SIZES = [15, 16, 17.5, 19, 21];
const LEVELS = [{ id: 'lvSoft', b: 0.9, s: 0.2 }, { id: 'lvSofter', b: 0.8, s: 0.32 }, { id: 'lvSoftest', b: 0.7, s: 0.45 }];
const BREAK_EVERY = 25 * 60;
const pref = (k, d) => { try { return localStorage.getItem('reader_' + k) ?? d; } catch { return d; } };
const setPref = (k, v) => { try { localStorage.setItem('reader_' + k, String(v)); } catch { /* private mode */ } };
const today = () => new Date().toISOString().slice(0, 10);
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function BookReader() {
  const { bookId, lessonId } = useParams();
  const nav = useNavigate();
  const { lang, isRtl } = useLocale();
  const { q } = useLibText();
  const [book, setBook] = useState(null);
  const [progress, setProgress] = useState(null);
  const [data, setData] = useState(null);
  const [state, setState] = useState('loading'); // loading | ok | locked | missing | error
  const [toc, setToc] = useState(false);
  const [menu, setMenu] = useState(false);
  const [theme, setTheme] = useState(() => pref('theme', 'light'));
  const [size, setSize] = useState(() => Number(pref('size', 2)));
  const [font, setFont] = useState(() => pref('font', 'serif'));
  const [study, setStudy] = useState(() => pref('study', '0') === '1');
  const [level, setLevel] = useState(() => Math.min(2, Number(pref('level', 0))));
  const [pct, setPct] = useState(0);
  const [studySec, setStudySec] = useState(() => Number(pref('study_' + today(), 0)));
  const [breakDue, setBreakDue] = useState(false);
  const [breakLeft, setBreakLeft] = useState(0);
  const [toast, setToast] = useState('');
  const scroller = useRef(null);
  const latest = useRef({ pos: null, pct: 0 });  // what to save
  const dirty = useRef(false);
  const lastSavedPct = useRef(-1);

  const owned = !!data?.owned;
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const Next = isRtl ? ChevronLeft : ChevronRight;
  const Prev = isRtl ? ChevronRight : ChevronLeft;

  // ── data ──
  useEffect(() => { api.get(`/marketplace/books/${bookId}`).then((r) => setBook(r.data)).catch(() => setBook(null)); }, [bookId]);
  const loadProgress = useCallback(() => api.get(`/marketplace/books/${bookId}/progress`).then((r) => { setProgress(r.data); return r.data; }).catch(() => null), [bookId]);
  useEffect(() => { loadProgress(); }, [loadProgress]);

  const lessons = useMemo(() => (book?.units || []).flatMap((u) => (u.lessons || []).map((l) => ({ ...l, unit: u }))), [book]);
  const doneMap = useMemo(() => new Map((progress?.per_lesson || []).map((p) => [p.lesson_id, p.progress_pct])), [progress]);

  // no chapter in the URL → where the reader stopped, else the first chapter
  useEffect(() => {
    if (lessonId || !book) return;
    loadProgress().then((p) => {
      const last = p && p.last_lesson_id && lessons.some((l) => l.id === p.last_lesson_id) ? p.last_lesson_id : lessons[0]?.id;
      if (last) nav(`/library/${bookId}/read/${last}`, { replace: true }); else setState('missing');
    });
  }, [lessonId, book, lessons, bookId, nav, loadProgress]);

  // the chapter
  useEffect(() => {
    if (!lessonId) return undefined;
    let on = true;
    setState('loading'); setPct(0); lastSavedPct.current = -1; latest.current = { pos: null, pct: 0 };
    api.get(`/marketplace/books/${bookId}/lessons/${lessonId}`)
      .then((r) => {
        if (!on) return;
        // chapters with exercises open in the lesson player instead
        if (!fileBlockOf(r.data.content) && !isReadable(r.data.content)) { nav(`/school/lessons/${lessonId}`, { replace: true }); return; }
        setData(r.data); setState('ok');
        if (r.data.owned) api.post(`/marketplace/books/${bookId}/progress`, { lesson_id: lessonId, progress_pct: 0 }).catch(() => {}); // remembers this as the last chapter
      })
      .catch((e) => { if (on) setState(e.response?.status === 403 ? 'locked' : e.response?.status === 404 ? 'missing' : 'error'); });
    return () => { on = false; };
  }, [bookId, lessonId, nav]);

  // ── saving where the reader is ──
  const flush = useCallback((exit = false) => {
    if (!dirty.current || !data?.owned || !lessonId) return;
    dirty.current = false;
    const { pos, pct: p } = latest.current;
    const body = { lesson_id: lessonId, progress_pct: p, position: pos || undefined };
    if (exit) {
      try {
        fetch(`${api.defaults.baseURL}/marketplace/books/${bookId}/progress`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` }, body: JSON.stringify(body) }).catch(() => {});
      } catch { /* closing */ }
    } else {
      api.post(`/marketplace/books/${bookId}/progress`, body).catch(() => {});
    }
    lastSavedPct.current = p;
  }, [bookId, lessonId, data]);

  const onPosition = useCallback((pos, p) => {
    setPct(p); latest.current = { pos, pct: p }; dirty.current = true;
    if (p >= 95 && lastSavedPct.current < 100) { latest.current.pct = 100; flush(); lastSavedPct.current = 100; loadProgress(); }
  }, [flush, loadProgress]);

  useEffect(() => {                       // every few seconds while reading
    const t = setInterval(() => flush(), 4000);
    return () => clearInterval(t);
  }, [flush]);
  useEffect(() => {                       // and when the tab is hidden or closed
    const hide = () => { if (document.visibilityState === 'hidden') flush(true); };
    const unload = () => flush(true);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', unload);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', unload); flush(true); };
  }, [flush]);

  // article chapters: position = scroll ratio, restored on open
  const file = fileBlockOf(data?.content);
  const onScroll = useCallback(() => {
    const el = scroller.current; if (!el || file) return;
    const ratio = Math.min(1, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight));
    onPosition({ scroll: Number(ratio.toFixed(4)) }, Math.round(ratio * 100));
  }, [file, onPosition]);
  useEffect(() => {
    if (state !== 'ok' || !data || file) return;
    const r = data.saved?.position?.scroll || 0;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = scroller.current; if (!el) return;
      el.scrollTop = r * Math.max(0, el.scrollHeight - el.clientHeight);
      if (r > 0.02) { setToast(q('resumed')); setTimeout(() => setToast(''), 2500); }
    }));
  }, [state, data, file]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── study mode: soft light, quiet screen, timer, break reminders ──
  useEffect(() => {
    if (!study) return undefined;
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setStudySec((s) => {
        const n = s + 1;
        if (n % 10 === 0) setPref('study_' + today(), n);
        if (n % BREAK_EVERY === 0) setBreakDue(true);
        return n;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [study]);
  useEffect(() => {
    if (breakLeft <= 0) return undefined;
    const t = setTimeout(() => { setBreakLeft((n) => n - 1); if (breakLeft === 1) { setToast(q('breakOver')); setTimeout(() => setToast(''), 3000); } }, 1000);
    return () => clearTimeout(t);
  }, [breakLeft]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleStudy = useCallback(() => setStudy((v) => { setPref('study', v ? 0 : 1); if (v) { setBreakDue(false); setBreakLeft(0); } return !v; }), []);
  useEffect(() => {
    const key = (e) => { if ((e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && !/input|textarea|select/i.test(e.target.tagName)) toggleStudy(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [toggleStudy]);

  const go = (l) => { if (!l || l.locked) return; flush(); setToc(false); nav(`/library/${bookId}/read/${l.id}`); };
  const finishAndNext = () => {
    latest.current = { pos: latest.current.pos, pct: 100 }; dirty.current = true; flush(); loadProgress();
    if (data?.next && !data.next.locked) go(data.next); else nav(`/library/${bookId}`);
  };

  const title = book ? pick(book, 'title', lang) : '';
  const lessonTitle = data ? pick(data.lesson, 'title', lang) : '';
  const lv = LEVELS[level];
  const style = { '--reader-size': SIZES[size] + 'px', '--sb': lv.b, '--ss': lv.s };

  return (
    <div className={`reader reader-${theme} ${font === 'serif' ? 'reader-serif' : 'reader-sans'} ${study ? 'reader-study' : ''}`} style={style}>
      <header className="reader-top">
        <Link to={`/library/${bookId}`} className="reader-icon" aria-label={q('backToBook')}><BackIcon size={18} /></Link>
        <div className="min-w-0 flex-1">
          <div className="reader-top-book">{title}</div>
          <div className="reader-top-lesson">{lessonTitle}</div>
        </div>
        {study && <span className="reader-timer" title={q('studyTime')} dir="ltr"><Clock size={13} /> {mmss(studySec % 6000)}</span>}
        <button type="button" className={`reader-icon ${study ? 'is-on' : ''}`} onClick={toggleStudy} aria-pressed={study} aria-label={q('studyMode')} title={`${q('studyMode')} (S)`}><Eye size={18} /></button>
        <button type="button" className="reader-icon" onClick={() => { setMenu((v) => !v); setToc(false); }} aria-label={q('readingSettings')} aria-expanded={menu}><Type size={18} /></button>
        <button type="button" className="reader-icon" onClick={() => { setToc((v) => !v); setMenu(false); }} aria-label={q('contents')}><ListTree size={18} /></button>
        <div className="reader-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div style={{ width: pct + '%' }} /></div>
      </header>

      {menu && (
        <div className="reader-menu" role="dialog" aria-label={q('readingSettings')}>
          <div className="reader-menu-row"><span>{q('textSize')}</span>
            <div className="reader-seg">
              <button type="button" onClick={() => { const v = Math.max(0, size - 1); setSize(v); setPref('size', v); }} disabled={size === 0} aria-label={q('smaller')}>A−</button>
              <button type="button" onClick={() => { const v = Math.min(SIZES.length - 1, size + 1); setSize(v); setPref('size', v); }} disabled={size === SIZES.length - 1} aria-label={q('larger')}>A+</button>
            </div></div>
          <div className="reader-menu-row"><span>{q('font')}</span>
            <div className="reader-seg">{['serif', 'sans'].map((k) => <button key={k} type="button" aria-pressed={font === k} onClick={() => { setFont(k); setPref('font', k); }}>{q(k)}</button>)}</div></div>
          <div className="reader-menu-row"><span>{q('theme')}</span>
            <div className="reader-seg">{['light', 'sepia', 'dark'].map((k) => <button key={k} type="button" aria-pressed={theme === k} onClick={() => { setTheme(k); setPref('theme', k); }}>{q(k)}</button>)}</div></div>
          <div className="reader-menu-sep" />
          <div className="reader-menu-row"><span>{q('studyMode')} <kbd className="reader-kbd">S</kbd></span>
            <button type="button" role="switch" aria-checked={study} onClick={toggleStudy} className="reader-switch"><span /></button></div>
          <p className="reader-menu-hint">{q('studyHint')}</p>
          {study && (
            <div className="reader-menu-row"><span>{q('studyLevel')}</span>
              <div className="reader-seg">{LEVELS.map((l, i) => <button key={l.id} type="button" aria-pressed={level === i} onClick={() => { setLevel(i); setPref('level', i); }}>{q(l.id)}</button>)}</div></div>
          )}
        </div>
      )}

      <div className="reader-body">
        <aside className={`reader-toc ${toc ? 'is-open' : ''}`} aria-label={q('contents')}>
          <div className="reader-toc-head"><span>{q('contents')}</span></div>
          <nav>
            {(book?.units || []).map((u) => (
              <div key={u.id} className="reader-toc-unit">
                {book.units.length > 1 && <div className="reader-toc-unit-title">{u.rank_order}. {pick(u, 'title', lang)}</div>}
                {(u.lessons || []).map((l) => {
                  const active = l.id === lessonId; const p = doneMap.get(l.id) || 0;
                  return (
                    <button key={l.id} type="button" className={`reader-toc-item ${active ? 'is-active' : ''}`} onClick={() => go({ id: l.id })} aria-current={active ? 'true' : undefined}>
                      <span className="reader-toc-mark">{p >= 100 ? <Check size={12} /> : null}</span>
                      <span className="min-w-0 flex-1 truncate">{pick(l, 'title', lang)}</span>
                      {p > 0 && p < 100 && <span className="reader-toc-pct" dir="ltr">{p}%</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </aside>
        {toc && <button type="button" className="reader-scrim" onClick={() => setToc(false)} aria-label={q('close')} />}

        <main ref={scroller} onScroll={onScroll} className="reader-scroll" onClick={() => menu && setMenu(false)}>
          <div className={`reader-page ${file?.props?.kind === 'pdf' ? 'reader-page-wide' : ''}`}>
            {state === 'loading' && <div className="reader-skeleton" aria-busy="true"><div /><div /><div /><div /></div>}
            {state === 'locked' && (
              <div className="reader-note"><Lock size={28} /><h2>{q('lockedTitle')}</h2><p>{q('lockedBody')}</p>
                <Link to={`/library/${bookId}`} className="reader-btn">{q('goToBook')}</Link></div>
            )}
            {(state === 'missing' || state === 'error') && (
              <div className="reader-note"><h2>{state === 'missing' ? q('chapterMissing') : q('loadError')}</h2>
                <Link to={`/library/${bookId}`} className="reader-btn">{q('backToBook')}</Link></div>
            )}
            {state === 'ok' && data && (
              <article>
                <div className="reader-kicker">
                  <span>{fill(q('chapterOf'), { i: data.position.index, n: data.position.total })}</span>
                  {data.lesson.estimated_minutes ? <span className="inline-flex items-center gap-1"><Clock size={13} /> {fill(q('minRead'), { n: data.lesson.estimated_minutes })}</span> : null}
                </div>
                {file
                  ? <FileViewer key={lessonId} bookId={bookId} lessonId={lessonId} kind={file.props?.kind} scrollerRef={scroller} saved={data.saved?.position} onPosition={onPosition} />
                  : <ArticleBlocks content={data.content} />}

                <footer className="reader-foot">
                  <button type="button" className="reader-btn reader-btn-primary" onClick={finishAndNext}>
                    {data.next && !data.next.locked ? <>{q('doneNext')} <Next size={16} /></> : <><Check size={16} /> {q('done')}</>}
                  </button>
                  <div className="reader-pager">
                    {data.prev ? (
                      <button type="button" onClick={() => go(data.prev)} className="reader-pager-card">
                        <span className="reader-pager-dir"><Prev size={14} /> {q('previous')}</span>
                        <span className="reader-pager-title">{pick(data.prev, 'title', lang)}</span>
                      </button>
                    ) : <span />}
                    {data.next ? (
                      <button type="button" onClick={() => go(data.next)} disabled={data.next.locked} className="reader-pager-card is-next">
                        <span className="reader-pager-dir">{data.next.locked ? <Lock size={13} /> : null} {q('next')} <Next size={14} /></span>
                        <span className="reader-pager-title">{pick(data.next, 'title', lang)}</span>
                      </button>
                    ) : <span />}
                  </div>
                </footer>
              </article>
            )}
          </div>
        </main>
      </div>

      {study && <div className="reader-vignette" aria-hidden="true" />}
      {toast && <div className="reader-toast" role="status">{toast}</div>}
      {study && breakDue && breakLeft === 0 && (
        <div className="reader-break" role="alertdialog" aria-label={q('breakTitle')}>
          <strong>{q('breakTitle')}</strong>
          <p>{q('breakBody')}</p>
          <div className="reader-break-actions">
            <button type="button" className="reader-btn reader-btn-primary" onClick={() => { setBreakDue(false); setBreakLeft(20); }}>{q('breakStart')}</button>
            <button type="button" className="reader-btn" onClick={() => setBreakDue(false)}>{q('breakKeep')}</button>
          </div>
        </div>
      )}
      {breakLeft > 0 && <div className="reader-rest" role="status"><span>{fill(q('breakRunning'), { n: breakLeft })}</span></div>}
    </div>
  );
}
