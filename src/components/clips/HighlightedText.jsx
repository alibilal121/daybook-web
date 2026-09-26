/** Renders `text` with the server-computed [start, end) ranges marked. */
export default function HighlightedText({ text = '', ranges = [] }) {
  if (!ranges?.length) return <>{text}</>;
  const out = [];
  let at = 0;
  ranges.forEach(([s, e], i) => {
    if (s > at) out.push(text.slice(at, s));
    out.push(
      <mark key={i} className="rounded-md bg-amber-200 px-0.5 text-ink">{text.slice(s, e)}</mark>
    );
    at = e;
  });
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}
