import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useLibText } from '../../pages/library/libHelpers';

const textOf = (b) => (Array.isArray(b.content) ? b.content.map((c) => c.text).join(' ') : '');

function CodeBlock({ text }) {
  const { q } = useLibText();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard blocked */ }
  };
  return (
    <figure className="reader-code" dir="ltr">
      <button type="button" onClick={copy} className="reader-code-copy" aria-label={q('copy')}>
        {done ? <Check size={14} /> : <Copy size={14} />}<span>{done ? q('copied') : q('copy')}</span>
      </button>
      <pre><code>{text}</code></pre>
    </figure>
  );
}

/** Long-form reading layout for a chapter made of heading / paragraph / list / code blocks. */
export default function ArticleBlocks({ content }) {
  const { q } = useLibText();
  const blocks = content && Array.isArray(content.blocks) ? content.blocks : [];
  if (!blocks.length) return <p className="reader-empty">{q('noContent')}</p>;
  return (
    <div className="reader-article">
      {blocks.map((b, i) => {
        const key = b.id || i;
        if (b.type === 'heading') {
          const Tag = 'h' + Math.min(Math.max(Number(b.props?.level) || 2, 1), 3);
          return <Tag key={key} dir="auto">{textOf(b)}</Tag>;
        }
        if (b.type === 'paragraph' || b.type === 'text') return <p key={key} dir="auto">{textOf(b)}</p>;
        if (b.type === 'code') return <CodeBlock key={key} text={textOf(b)} />;
        if (b.type === 'bulletList' || b.type === 'bullet_list' || b.type === 'list') {
          const items = Array.isArray(b.items) ? b.items : (Array.isArray(b.content) ? b.content : []);
          return <ul key={key} dir="auto">{items.map((it, j) => <li key={j}>{typeof it === 'string' ? it : it.text}</li>)}</ul>;
        }
        return null;
      })}
    </div>
  );
}
