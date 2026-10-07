import { lazy, Suspense, useEffect, useState } from 'react';
import api from '../../api/client';
import { useLibText } from '../../pages/library/libHelpers';
import TextViewer from './TextViewer';

// the heavy viewers load only when a chapter is a file
const PdfViewer = lazy(() => import('./PdfViewer'));
const EpubViewer = lazy(() => import('./EpubViewer'));

/** Fetches a chapter's file (it needs the sign-in token, so it can't be a plain link) and opens it in its viewer. */
export default function FileViewer({ bookId, lessonId, kind, scrollerRef, saved, onPosition }) {
  const { q } = useLibText();
  const [data, setData] = useState(null);
  const [pct, setPct] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dead = false;
    setData(null); setFailed(false); setPct(0);
    api.get(`/marketplace/books/${bookId}/lessons/${lessonId}/file`, {
      responseType: 'arraybuffer',
      timeout: 180000, // book files can be large
      onDownloadProgress: (e) => { if (e.total && !dead) setPct(Math.round((e.loaded / e.total) * 100)); },
    }).then((r) => { if (!dead) setData(r.data); }).catch(() => { if (!dead) setFailed(true); });
    return () => { dead = true; };
  }, [bookId, lessonId]);

  if (failed) return <p className="reader-empty">{q('fileFailed')}</p>;
  if (!data) {
    return (
      <div className="reader-note" aria-busy="true">
        <p>{q('opening')}{pct ? ` ${pct}%` : ''}</p>
        <div className="reader-skeleton w-full"><div /><div /><div /></div>
      </div>
    );
  }
  const Viewer = kind === 'pdf' ? PdfViewer : kind === 'epub' ? EpubViewer : TextViewer;
  return (
    <Suspense fallback={<div className="reader-skeleton" aria-busy="true"><div /><div /><div /></div>}>
      <Viewer data={data} scrollerRef={scrollerRef} saved={saved} onPosition={onPosition} />
    </Suspense>
  );
}
