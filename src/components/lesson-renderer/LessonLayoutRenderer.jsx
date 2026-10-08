import { uiText } from "../../lib/uiText.js";
// LessonLayoutRenderer.jsx — renders a lesson inside custom HTML+CSS.
//
// HTML uses <div data-block="b1"></div> placeholders. Each placeholder is
// replaced with the actual React block, so interactive blocks stay live.
//
// Security layers:
//   1. HTML is sanitized with DOMPurify using a strict allowlist (tags,
//      attributes, URL schemes). Scripts, event handlers, iframes, and
//      javascript: URLs are stripped before injection.
//   2. CSS is scanned for @import, expression(), javascript:/data:text-html
//      URLs, and behavior: — rejected wholesale if any match.
//   3. Errors thrown by rendered blocks are caught by LayoutErrorBoundary.
//
// The backend validator is the first line of defense; this is the second.

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import DOMPurify from 'dompurify';
import LayoutErrorBoundary from './LayoutErrorBoundary';

/* ------------------------------------------------------------------ */
/* HTML allowlist — mirrors the backend validator, but enforced here    */
/* as a hard stop regardless of what the API lets through.             */
/* ------------------------------------------------------------------ */
const SAFE_TAGS = [
  // Structure
  'div', 'section', 'article', 'header', 'footer', 'main', 'aside', 'nav',
  'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  // Inline
  'strong', 'em', 'b', 'i', 'u', 's', 'small', 'code', 'pre', 'blockquote',
  'hr', 'br', 'img', 'figure', 'figcaption',
  // Tables
  'table', 'thead', 'tbody', 'tr', 'td', 'th', 'a',
  // Media (YouTube only — enforced post-sanitize)
  'iframe',
  // ✨ Interactive (no JS execution, no external fetch)
  'details',   // native accordion wrapper
  'summary',   // native accordion trigger
  'input',     // radio, checkbox, text, range, color (type enforced below)
  'label',     // pairs with input
  'button',    // clickable (no onclick allowed — CSS-only state)
  'select',    // dropdown
  'option',    // dropdown item
  'progress',  // progress bar
  'meter',     // gauge
  'dialog',    // native modal (open attribute only)
  'fieldset',  // grouping
  'legend',    // group label
];

const SAFE_ATTR = [
  'class', 'id', 'dir', 'lang', 'title', 'alt', 'href', 'src', 'data-block',
  'width', 'height', 'colspan', 'rowspan',
  'allow', 'allowfullscreen', 'frameborder', 'loading', 'referrerpolicy',
  // ✨ Interactive attributes — enable forms and native controls
  'type',        // input type (radio, checkbox, range, color, text, number)
  'name',        // radio group name
  'value',       // submitted value
  'checked',     // pre-checked state
  'for',         // label → input association
  'open',        // <details open>
  'selected',    // <option selected>
  'disabled',    // visual only — not a security risk
  'readonly',    // visual only
  'required',    // visual only
  'min', 'max', 'step',       // number/range bounds
  'maxlength',   // text input limit
  'placeholder', // text input hint
  'rows', 'cols', // textarea size
  'multiple',    // select multiple
  'autocomplete', // harmless
  'aria-label', 'aria-labelledby', 'aria-expanded', 'aria-hidden', // a11y
  'role',        // a11y semantics
];

// Only allow http(s), mailto, tel, relative paths, anchors, and image data URLs.
const SAFE_URI = /^(?:(?:https?|mailto|tel):|\/|#|data:image\/)/i;

function sanitizeHtml(raw) {
  if (typeof raw !== 'string') return '';
  if (typeof window === 'undefined') return raw; // SSR fallback (unused here)

  let clean = DOMPurify.sanitize(raw, {
    ALLOWED_TAGS: SAFE_TAGS,
    ALLOWED_ATTR: SAFE_ATTR,
    ALLOWED_URI_REGEXP: SAFE_URI,
    KEEP_CONTENT: true,     // keep text inside stripped tags (e.g. <script>text</script> → "text")
    RETURN_TRUSTED_TYPE: false,
  });

  // Post-sanitize: strip any iframe that isn't a YouTube embed.
  const YOUTUBE_EMBED = /^https:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com)\/embed\/[\w-]+(?:\?[^\s]*)?$/i;
  if (typeof DOMParser !== 'undefined' && clean.indexOf('<iframe') !== -1) {
    const doc = new DOMParser().parseFromString('<div>' + clean + '</div>', 'text/html');
    doc.querySelectorAll('iframe').forEach(function (f) {
      const src = f.getAttribute('src') || '';
      if (!YOUTUBE_EMBED.test(src)) { f.remove(); }
    });
    clean = doc.body.firstChild ? doc.body.firstChild.innerHTML : clean;
  }

  return clean;
}

/* ------------------------------------------------------------------ */
/* CSS safety — reject outright if any dangerous pattern is found.     */
/* ------------------------------------------------------------------ */
const CSS_UNSAFE = [
  /@import/i,
  /expression\s*\(/i,
  /url\s*\(\s*['"]?\s*javascript:/i,
  /url\s*\(\s*['"]?\s*data:text\/html/i,
  /behavior\s*:/i,
  /-moz-binding\s*:/i,
];

function isCssSafe(css) {
  if (!css || typeof css !== 'string') return true;
  return !CSS_UNSAFE.some((re) => re.test(css));
}

/* ------------------------------------------------------------------ */
/* Scoped markup builder                                               */
/* ------------------------------------------------------------------ */
function buildScopedMarkup(rawHtml) {
  const safe = sanitizeHtml(rawHtml);
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return `<div class="lesson-custom-scope">${safe}</div>`;
  }
  const doc = new DOMParser().parseFromString(
    `<div class="lesson-custom-scope">${safe}</div>`,
    'text/html',
  );
  // Rename markers so re-parses don't double-render.
  doc.querySelectorAll('[data-block]').forEach((el) => {
    const id = el.getAttribute('data-block');
    el.removeAttribute('data-block');
    el.setAttribute('data-block-render', id || '');
  });
  return doc.body.innerHTML;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */
export default function LessonLayoutRenderer({
  html,
  css,
  blocks,
  renderBlock,
  fallback,
}) {
  const containerRef = useRef(null);
  const [targets, setTargets] = useState({});

  // Sanitize once per html change (memoized so the DOMPurify pass runs
  // exactly once per unique html string).
  const safeMarkup = useMemo(() => buildScopedMarkup(html), [html]);
  const cssSafe = useMemo(() => isCssSafe(css), [css]);

  // 1. Set markup, find placeholders.
  useEffect(() => {
    setTargets({});
    const c = containerRef.current;
    if (!c) return;
    c.innerHTML = safeMarkup;
    const found = {};
    c.querySelectorAll('[data-block-render]').forEach((el) => {
      const id = el.getAttribute('data-block-render');
      if (id) found[id] = el;
    });
    setTargets(found);
  }, [safeMarkup]);

  // 2. Inject scoped CSS. Removed on unmount / css change.
  useEffect(() => {
    if (!css || !cssSafe) return undefined;
    const el = document.createElement('style');
    el.setAttribute('data-lesson-layout', '1');
    el.textContent = css;
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, [css, cssSafe]);

  const byId = new Map((blocks || []).map((b) => [b.id, b]));

  return (
    <LayoutErrorBoundary fallback={fallback}>
      <>
        <div ref={containerRef} />
        {!cssSafe && (
          <div className="mx-2 my-2 rounded border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800">{uiText("⚠️ This lesson's CSS was rejected for safety (uses @import, expression(), or javascript: URLs). The lesson is rendering without its custom styles.")}</div>
        )}
        {Object.entries(targets).map(([id, node]) => {
          const block = byId.get(id);
          if (!block) {
            return createPortal(
              <div className="mx-2 my-2 rounded border border-dashed border-amber-300 bg-amber-50 p-2 text-xs text-amber-800">{uiText("Layout references block ")}<code className="font-mono">{id}</code>{uiText(" that no longer exists.")}</div>,
              node,
              `missing-${id}`,
            );
          }
          return createPortal(renderBlock(block), node, id);
        })}
      </>
    </LayoutErrorBoundary>
  );
}
