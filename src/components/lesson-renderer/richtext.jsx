// richtext.jsx — renders markdown-lite into safe JSX.
// Syntax: **bold** *italic* `code` [label](url) <u>underline</u>

import React from 'react';

const PATTERNS = [
  {
    re: /\[([^\]]+)\]\(([^)\s]+)\)/g,
    render: (m, key) => (
      <a key={key} href={m[2]} target="_blank" rel="noopener noreferrer"
         className="text-emerald-700 underline hover:text-emerald-900">
        {m[1]}
      </a>
    ),
  },
  {
    re: /`([^`]+)`/g,
    render: (m, key) => (
      <code key={key} className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[0.9em]">{m[1]}</code>
    ),
  },
  {
    re: /\*\*([^*]+)\*\*/g,
    render: (m, key) => <strong key={key}>{m[1]}</strong>,
  },
  {
    re: /\*([^*]+)\*/g,
    render: (m, key) => <em key={key}>{m[1]}</em>,
  },
  {
    re: /<u>([^<]+)<\/u>/g,
    render: (m, key) => <u key={key}>{m[1]}</u>,
  },
];

export function renderRichText(text) {
  if (!text) return null;
  const nodes = [];
  let remaining = String(text);
  let k = 0;

  while (remaining.length > 0) {
    let earliest = null;
    let pat = null;

    for (const p of PATTERNS) {
      p.re.lastIndex = 0;
      const m = p.re.exec(remaining);
      if (m && (!earliest || m.index < earliest.index)) {
        earliest = m;
        pat = p;
      }
    }

    if (!earliest) { nodes.push(remaining); break; }
    if (earliest.index > 0) nodes.push(remaining.slice(0, earliest.index));
    nodes.push(pat.render(earliest, 'rt_' + (k++)));
    remaining = remaining.slice(earliest.index + earliest[0].length);
  }
  return <>{nodes}</>;
}
