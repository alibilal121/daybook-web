import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/client';
import FileViewer from '../../components/reader/FileViewer';
import ReaderShell from '../../components/reader/ReaderShell';
import { useLibText } from './libHelpers';

/** A learner's own uploaded book: same reader, own file and own saved place. */
export default function MyBookReader() {
  const { id } = useParams();
  const { q } = useLibText();
  const [book, setBook] = useState(null);
  const [state, setState] = useState('loading');
  const [pct, setPct] = useState(0);
  const [toast, setToast] = useState('');
  const scroller = useRef(null);
  const latest = useRef({ pos: null, pct: 0 });
  const dirty = useRef(false);

  useEffect(() => {
    let on = true;
    api.get(`/library/mine/${id}`).then((r) => { if (on) { setBook(r.data); setPct(r.data.progress_pct || 0); setState('ok'); if (r.data.position && (r.data.progress_pct || 0) > 1) { setToast(q('resumed')); setTimeout(() => setToast(''), 2500); } } })
      .catch((e) => { if (on) setState(e.response?.status === 404 ? 'missing' : 'error'); });
    return () => { on = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const flush = useCallback((exit = false) => {
    if (!dirty.current) return;
    dirty.current = false;
    const body = { progress_pct: latest.current.pct, position: latest.current.pos || undefined };
    if (exit) {
      try { fetch(`${api.defaults.baseURL}/library/mine/${id}/progress`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` }, body: JSON.stringify(body) }).catch(() => {}); } catch { /* closing */ }
    } else api.post(`/library/mine/${id}/progress`, body).catch(() => {});
  }, [id]);

  const onPosition = useCallback((pos, p) => { setPct(p); latest.current = { pos, pct: p }; dirty.current = true; }, []);
  useEffect(() => { const t = setInterval(() => flush(), 4000); return () => clearInterval(t); }, [flush]);
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') flush(true); };
    const unload = () => flush(true);
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', unload);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', unload); flush(true); };
  }, [flush]);

  // text books have no viewer of their own scrolling: the page scroll is the position
  const onScroll = useCallback(() => {}, []);

  return (
    <ReaderShell backTo="/library" title={q('yours')} subtitle={book?.title || ''} pct={pct} scrollerRef={scroller} onScroll={onScroll} wide={book?.kind === 'pdf'} toast={toast}>
      {state === 'loading' && <div className="reader-skeleton" aria-busy="true"><div /><div /><div /><div /></div>}
      {state !== 'loading' && state !== 'ok' && (
        <div className="reader-note"><h2>{q('loadError')}</h2><Link to="/library" className="reader-btn">{q('back')}</Link></div>
      )}
      {state === 'ok' && book && (
        <FileViewer key={book.id} url={`/library/mine/${book.id}/file`} kind={book.kind} scrollerRef={scroller} saved={book.position} onPosition={onPosition} />
      )}
    </ReaderShell>
  );
}
