import { useCallback, useEffect, useMemo } from 'react';

/** Plain-text books: paragraphs split on blank lines, in the reader's typography; remembers the scroll position. */
export default function TextViewer({ data, scrollerRef, saved, onPosition }) {
  const paragraphs = useMemo(() => new TextDecoder('utf-8').decode(new Uint8Array(data)).replace(/\r\n?/g, '\n').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean), [data]);

  useEffect(() => {
    const r = saved?.scroll || 0;
    requestAnimationFrame(() => requestAnimationFrame(() => { const sc = scrollerRef.current; if (sc) sc.scrollTop = r * Math.max(0, sc.scrollHeight - sc.clientHeight); }));
  }, [paragraphs, saved, scrollerRef]);

  const emit = useCallback(() => {
    const sc = scrollerRef.current; if (!sc) return;
    const ratio = Math.min(1, sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight));
    onPosition({ scroll: Number(ratio.toFixed(4)) }, Math.round(ratio * 100));
  }, [onPosition, scrollerRef]);

  useEffect(() => {
    const sc = scrollerRef.current; if (!sc) return undefined;
    let raf = 0; const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(emit); };
    sc.addEventListener('scroll', on, { passive: true });
    return () => { sc.removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, [emit, scrollerRef]);

  return <div className="reader-article">{paragraphs.map((p, i) => <p key={i} dir="auto">{p}</p>)}</div>;
}
