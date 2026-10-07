import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, Lock } from 'lucide-react';
import api from '../../api/client';
import ArticleBlocks from '../../components/reader/ArticleBlocks';
import FileViewer from '../../components/reader/FileViewer';
import AudioPlayer from '../../components/reader/AudioPlayer';
import ReaderShell from '../../components/reader/ReaderShell';
import { useLocale } from '../../contexts/LocaleContext';
import { audioBlockOf, fileBlockOf, fill, isReadable, pick, useLibText } from './libHelpers';

export default function BookReader() {
  const { bookId, lessonId } = useParams();
  const nav = useNavigate();
  const { lang, isRtl } = useLocale();
  const { q } = useLibText();
  const [book, setBook] = useState(null);
  const [progress, setProgress] = useState(null);
  const [data, setData] = useState(null);
  const [state, setState] = useState('loading'); // loading | ok | locked | missing | error
  const [pct, setPct] = useState(0);
  const [toast, setToast] = useState('');
  const scroller = useRef(null);
  const latest = useRef({ pos: null, pct: 0 });  // what to save
  const dirty = useRef(false);
  const lastSavedPct = useRef(-1);

  const owned = !!data?.owned; // eslint-disable-line no-unused-vars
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
  const audio = audioBlockOf(data?.content);
  const onScroll = useCallback(() => {
    const el = scroller.current; if (!el || file || audio) return;
    const ratio = Math.min(1, el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight));
    onPosition({ scroll: Number(ratio.toFixed(4)) }, Math.round(ratio * 100));
  }, [file, audio, onPosition]);
  useEffect(() => {
    if (state !== 'ok' || !data || file || audio) return;
    const r = data.saved?.position?.scroll || 0;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = scroller.current; if (!el) return;
      el.scrollTop = r * Math.max(0, el.scrollHeight - el.clientHeight);
      if (r > 0.02) { setToast(q('resumed')); setTimeout(() => setToast(''), 2500); }
    }));
  }, [state, data, file, audio]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (l) => { if (!l || l.locked) return; flush(); nav(`/library/${bookId}/read/${l.id}`); };
  const finishAndNext = () => {
    latest.current = { pos: latest.current.pos, pct: 100 }; dirty.current = true; flush(); loadProgress();
    if (data?.next && !data.next.locked) go(data.next); else nav(`/library/${bookId}`);
  };

  const title = book ? pick(book, 'title', lang) : '';
  const lessonTitle = data ? pick(data.lesson, 'title', lang) : '';
  const fileUrl = `/marketplace/books/${bookId}/lessons/${lessonId}/file`;

  const toc = ({ closeToc }) => (
    <nav>
      {(book?.units || []).map((u) => (
        <div key={u.id} className="reader-toc-unit">
          {book.units.length > 1 && <div className="reader-toc-unit-title">{u.rank_order}. {pick(u, 'title', lang)}</div>}
          {(u.lessons || []).map((l) => {
            const active = l.id === lessonId; const p = doneMap.get(l.id) || 0;
            return (
              <button key={l.id} type="button" className={`reader-toc-item ${active ? 'is-active' : ''}`} onClick={() => { closeToc(); go({ id: l.id }); }} aria-current={active ? 'true' : undefined}>
                <span className="reader-toc-mark">{p >= 100 ? <Check size={12} /> : null}</span>
                <span className="min-w-0 flex-1 truncate">{pick(l, 'title', lang)}</span>
                {p > 0 && p < 100 && <span className="reader-toc-pct" dir="ltr">{p}%</span>}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <ReaderShell backTo={`/library/${bookId}`} title={title} subtitle={lessonTitle} pct={pct} toc={toc} scrollerRef={scroller} onScroll={onScroll} wide={file?.props?.kind === 'pdf'} toast={toast}>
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
          {audio
            ? <AudioPlayer key={lessonId} block={audio} saved={data.saved?.position} onPosition={onPosition} />
            : file
            ? <FileViewer key={lessonId} url={fileUrl} kind={file.props?.kind} scrollerRef={scroller} saved={data.saved?.position} onPosition={onPosition} />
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
    </ReaderShell>
  );
}
