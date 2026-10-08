import { uiText } from "../../lib/uiText.js";
// MarkdownPreview.jsx — minimal markdown renderer for the editor's live preview.
// Supports: # ## ###, - list items, **bold**, *italic*, `code`, [label](url), paragraph breaks.

import React from 'react';

const INLINE = [
  { re: /\[([^\]]+)\]\(([^)\s]+)\)/g,
    render: (m, k) => <a key={k} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">{m[1]}</a> },
  { re: /`([^`]+)`/g,
    render: (m, k) => <code key={k} className="rounded bg-raised px-1 py-0.5 font-mono text-[0.9em]">{m[1]}</code> },
  { re: /\*\*([^*]+)\*\*/g,
    render: (m, k) => <strong key={k}>{m[1]}</strong> },
  { re: /\*([^*]+)\*/g,
    render: (m, k) => <em key={k}>{m[1]}</em> },
];

function renderInline(text) {
  if (!text) return null;
  const nodes = [];
  let remaining = String(text);
  let k = 0;
  while (remaining.length > 0) {
    let earliest = null;
    let pat = null;
    for (const p of INLINE) {
      p.re.lastIndex = 0;
      const m = p.re.exec(remaining);
      if (m && (!earliest || m.index < earliest.index)) { earliest = m; pat = p; }
    }
    if (!earliest) { nodes.push(remaining); break; }
    if (earliest.index > 0) nodes.push(remaining.slice(0, earliest.index));
    nodes.push(pat.render(earliest, 'i' + (k++)));
    remaining = remaining.slice(earliest.index + earliest[0].length);
  }
  return <>{nodes}</>;
}

export default function MarkdownPreview({ text }) {
  if (!text) return <div className="text-sm text-mute italic">{uiText("Nothing to preview.")}</div>;
  const lines = String(text).split('\n');
  const out = [];
  let listBuffer = [];

  const flushList = () => {
    if (listBuffer.length === 0) return;
    out.push(
      <ul key={'ul' + out.length} className="my-3 ml-5 list-disc space-y-1 text-sm text-ink">
        {listBuffer.map((item, i) => <li key={i}>{renderInline(item)}</li>)}
      </ul>
    );
    listBuffer = [];
  };

  lines.forEach((line, i) => {
    const h1 = /^#\s+(.+)$/.exec(line);
    const h2 = /^##\s+(.+)$/.exec(line);
    const h3 = /^###\s+(.+)$/.exec(line);
    const li = /^[-*]\s+(.+)$/.exec(line);

    if (h1) { flushList(); out.push(<h1 key={i} className="mt-5 mb-2 text-2xl font-bold text-ink">{renderInline(h1[1])}</h1>); return; }
    if (h2) { flushList(); out.push(<h2 key={i} className="mt-4 mb-1.5 text-xl font-semibold text-ink">{renderInline(h2[1])}</h2>); return; }
    if (h3) { flushList(); out.push(<h3 key={i} className="mt-3 mb-1 text-lg font-semibold text-ink">{renderInline(h3[1])}</h3>); return; }
    if (li) { listBuffer.push(li[1]); return; }

    if (line.trim() === '') { flushList(); return; }
    flushList();
    out.push(<p key={i} className="my-2 text-sm leading-relaxed text-ink">{renderInline(line)}</p>);
  });

  flushList();
  return <div className="prose-sm">{out}</div>;
}
