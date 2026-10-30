import {MATHLAB_ADDITIONS_CSS,installMathLabAdditions} from '../../lib/mathlab-additions';
import {withSchoolBookBridge} from '../../lib/schoolBookBridge';
import BioLabLesson from '../../lib/BioLabLesson';
import PhysicsLesson from '../../lib/PhysicsLesson';
import ChemistryFirstLesson from '../../lib/ChemistryFirstLesson';
import {mountApprovedChemLab} from '../../lib/chemlab-approved-runtime.js';
import '../../lib/chemlab-labs.js';
import '../../lib/chemlab-hero.js';
import {getChemistryLabTemplate,CHEMLAB_CSS} from '../../lib/chemistry-theme';
import {buildPdfMirrorDocument} from '../../lib/pdf-mirror-document';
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
  'bdi', 'sub', 'sup', 'strong', 'em', 'b', 'i', 'u', 's', 'small', 'code', 'pre', 'blockquote',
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
  'canvas', 'progress',  // progress bar
  'meter',     // gauge
  'dialog',    // native modal (open attribute only)
  'fieldset',  // grouping
  'legend',    // group label

  // ── SVG (unlocked for illustrated lessons) ──
  'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc',
  'linearGradient', 'radialGradient', 'stop', 'pattern', 'marker',
  'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
  'text', 'tspan',
  'filter', 'feGaussianBlur', 'feOffset', 'feMerge', 'feMergeNode',
  'feColorMatrix', 'feBlend', 'feComposite',
  'clipPath', 'mask',
  'input', 'label', 'details', 'summary',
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

  // ── SVG attributes ──
  'viewBox', 'xmlns', 'xmlns:xlink', 'preserveAspectRatio',
  'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'd', 'points', 'transform',
  'fill', 'fill-opacity', 'fill-rule',
  'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity',
  'opacity',
  'gradientUnits', 'gradientTransform', 'offset', 'stop-color', 'stop-opacity',
  'spreadMethod', 'patternUnits', 'patternContentUnits', 'patternTransform',
  'text-anchor', 'dominant-baseline', 'font-family', 'font-size',
  'font-weight', 'font-style', 'letter-spacing', 'dx', 'dy',
  'xlink:href', 'clip-path', 'mask', 'filter',
  'clipPathUnits', 'maskUnits', 'maskContentUnits',
  'markerWidth', 'markerHeight', 'refX', 'refY', 'orient',
  'stdDeviation', 'in', 'in2', 'result', 'mode', 'values',
  'operator', 'k1', 'k2', 'k3', 'k4',
  'color-interpolation-filters',
  'for', 'type', 'checked', 'open', 'name', 'value', 'disabled',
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
    // These fields contain control types or SVG geometry, never URLs.
    ADD_URI_SAFE_ATTR: ['type', 'viewbox', 'points', 'stroke-width', 'cx', 'cy', 'r'],
    KEEP_CONTENT: true,     // keep text inside stripped tags (e.g. <script>text</script> → "text")
    RETURN_TRUSTED_TYPE: false,
    FORBID_TAGS: [
      'script', 'foreignObject',
      'animate', 'animateMotion', 'animateTransform', 'set',
      'style', 'link', 'meta', 'base',
    ],
    FORBID_ATTR: [
      'onload', 'onerror', 'onclick', 'onmouseover', 'onmouseenter',
      'onmouseleave', 'onfocus', 'onblur', 'onchange', 'oninput',
      'onbegin', 'onend', 'onrepeat',
    ],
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
  // Allow the standard Google Fonts CSS endpoint only. Other imports remain blocked.
  const checked = css.replace(/@import\s+url\(\s*(['"])(https:\/\/fonts\.googleapis\.com\/css2\?[^'"\r\n<>]*)\1\s*\)\s*;/gi, (rule, quote, url) => {
    try {
      const fontUrl = new URL(url);
      const keys = [...fontUrl.searchParams.keys()];
      return fontUrl.origin === 'https://fonts.googleapis.com' && fontUrl.pathname === '/css2' && fontUrl.searchParams.has('family') && keys.every(key => ['family', 'display'].includes(key)) ? '' : rule;
    } catch { return rule; }
  });
  return !CSS_UNSAFE.some((re) => re.test(checked));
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
function StandardLessonLayoutRenderer({
  html,
  css,
  blocks,
  renderBlock,
  onReadingProgress,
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

  // Fit native chemistry source pages without changing other lesson themes.
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !root.querySelector('.chem-book')) return undefined;
    let stopped = false, frame = 0;
    const fit = () => {
      if (stopped) return;
      root.querySelectorAll('.chem-book .chem-page').forEach(page => {
        const paper = page.querySelector('.paper');
        if (!paper) return;
        paper.style.transform = 'none';
        paper.style.right = '0px';
        const origin = paper.getBoundingClientRect();
        let bottom = 1263, left = 0, right = 893;
        paper.querySelectorAll('*').forEach(node => {
          const box = node.getBoundingClientRect();
          if (box.width && box.height) {
            bottom = Math.max(bottom, box.bottom - origin.top + 24);
            left = Math.min(left, box.left - origin.left);
            right = Math.max(right, box.right - origin.left);
          }
        });
        const scale = Math.min(1, page.clientWidth / (right - left));
        paper.style.right = ((right - 893) * scale) + 'px';
        paper.style.transform = 'scale(' + scale + ')';
        page.style.height = Math.ceil(bottom * scale) + 'px';
      });
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); };
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    root.querySelectorAll('.chem-book img').forEach(img => img.addEventListener('load', schedule));
    document.fonts.ready.then(schedule);
    schedule();
    return () => {
      stopped = true; cancelAnimationFrame(frame); observer.disconnect();
      root.querySelectorAll('.chem-book img').forEach(img => img.removeEventListener('load', schedule));
    };
  }, [safeMarkup, css]);


  // ChemLab experiments are trusted application components. Lesson markup
  // remains sanitized; no lesson-authored script is executed or evaluated.
  useEffect(() => {
    const container=containerRef.current;
    if(!container) return undefined;
    const books=[...container.querySelectorAll('.chem-book.chem-lab-theme')];
    if(!books.length) return undefined;
    const theme=()=>books.forEach(book=>{book.dataset.theme=document.documentElement.classList.contains('dark')?'dark':'light';});
    theme();
    const observer=new MutationObserver(theme);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});
    const controllers=[...container.querySelectorAll('[data-chemlab-lesson]')].map(node=>{
      const lesson=getChemistryLabTemplate(node.dataset.chemlabLesson);
      return lesson?window.ChemLabLabs.mount(node,lesson):null;
    }).filter(Boolean);
    controllers.push(...books.map(book=>mountApprovedChemLab(book)));
    return ()=>{observer.disconnect();controllers.forEach(controller=>controller.destroy());};
  },[safeMarkup]);

  useEffect(()=>{
    const node=containerRef.current;
    if(!onReadingProgress||!node?.querySelector('.chem-book.chem-lab-theme')) return undefined;
    let frame=0;
    const measure=()=>{const r=node.getBoundingClientRect();const d=Math.max(1,r.height-window.innerHeight+90);onReadingProgress(Math.max(0,Math.min(100,Math.round((90-r.top)/d*100))));};
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measure);};
    window.addEventListener('scroll',schedule,{passive:true,capture:true});window.addEventListener('resize',schedule);
    const resize=new ResizeObserver(schedule);resize.observe(node);schedule();
    return ()=>{cancelAnimationFrame(frame);resize.disconnect();window.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);};
  },[safeMarkup,onReadingProgress]);

  // 2. Inject scoped CSS. Removed on unmount / css change.
  useEffect(() => {
    if (!css || !cssSafe) return undefined;
    const el = document.createElement('style');
    el.setAttribute('data-lesson-layout', '1');
    el.textContent = css + (containerRef.current?.querySelector('.chem-book.chem-lab-theme') ? '\n' + CHEMLAB_CSS : '');
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, [css, cssSafe]);

  const byId = new Map((blocks || []).map((b) => [b.id, b]));

  return (
    <LayoutErrorBoundary fallback={fallback}>
      <>
        <div data-school-native="1" ref={containerRef} />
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

function MathematicsDocument({ documentHtml, title, onReadingProgress, messagePrefix = 'math' }) {
  const frame = useRef(null);
  const [height, setHeight] = useState(640);
  // Bridge React palette choices to the math document, which propagates to its experiments.
  const themedMathHtml = useMemo(() => {
    if(typeof documentHtml!=='string')return documentHtml;
    if (messagePrefix !== 'math') return documentHtml;
    const bridge = '<script data-erydu-math-palette-bridge>('+installMathLabAdditions.toString().replace(/<\/script/gi,'<\\/script')+')();<\/script>';
    // Hide the document's duplicate toolbar before its first paint; the app owns appearance.
    const shellStyle = '<style data-school-math-shell>body > header.bar, body > .math-v3-toolbar { display:none !important; } body { padding-top:0 !important; }.math-palette-widget{display:inline-flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:20px;padding:12px 16px;border:1px solid var(--grid);border-radius:18px;background:var(--card);color:var(--text);font:inherit}.math-palette-tools{display:flex;gap:10px}.math-palette-tools button{width:52px;height:52px;padding:5px;border:1px solid var(--grid);border-radius:50%;background:var(--paper);color:var(--swatch);cursor:pointer}.math-palette-tools svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}.math-palette-tools button[aria-pressed=true]{outline:2px solid var(--swatch);outline-offset:3px}.math-palette-tools button:focus-visible{outline:3px solid var(--gold);outline-offset:4px}@media print{.math-palette-widget{display:none}}</style>';
    return documentHtml.replace('</head>', shellStyle + '<style>'+MATHLAB_ADDITIONS_CSS+'</style></head>').replace('</body>', bridge + '</body>');
  }, [documentHtml, messagePrefix]);
  const publishTheme = () => {
    const root = document.documentElement;
    const dark = root.classList.contains('dark') || root.dataset.theme === 'dark' || getComputedStyle(root).colorScheme === 'dark';
    frame.current?.contentWindow?.postMessage({ type: 'erydu:theme', theme: dark ? 'dark' : 'light', embedded: true }, '*');
    let savedPalette; try { savedPalette=window.localStorage.getItem('erydu:math-palette'); } catch {}
    const palette = root.dataset.mathPalette || savedPalette || '1';
    if (messagePrefix === 'math') {
      frame.current?.contentWindow?.postMessage({ type: 'erydu:palette', palette }, '*');
    }
  };
  useEffect(() => {
    const receive = event => {
      if (event.source !== frame.current?.contentWindow) return;
      if (messagePrefix === 'math' && event.data?.type === 'erydu:palette-select' && ['blue','g','1','2','3','4'].includes(event.data.palette)) {
        document.documentElement.dataset.mathPalette=event.data.palette;
        try { window.localStorage.setItem('erydu:math-palette',event.data.palette); } catch {}
      }
      if (event.data?.type === `erydu:${messagePrefix}-size` && Number.isFinite(event.data.height)) {
        setHeight(Math.max(240, Math.min(1000000, event.data.height)));
      }
      if (event.data?.type === `erydu:${messagePrefix}-anchor` && Number.isFinite(event.data.top)) {
        let container = frame.current.parentElement;
        while (container && !/(auto|scroll)/.test(getComputedStyle(container).overflowY)) container = container.parentElement;
        const top = frame.current.getBoundingClientRect().top + event.data.top - 90;
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
        if (container) container.scrollTo({top: container.scrollTop + top - container.getBoundingClientRect().top, behavior});
        else window.scrollTo({top: window.scrollY + top, behavior});
      }
    };
    window.addEventListener('message', receive);
    const observer = new MutationObserver(publishTheme);
    observer.observe(document.documentElement, {attributes: true, attributeFilter: ['class', 'data-theme', 'data-math-palette', 'style']});
    publishTheme();
    return () => { window.removeEventListener('message', receive); observer.disconnect(); };
  }, [documentHtml, messagePrefix]);
  useEffect(() => {
    if (!onReadingProgress) return;
    const update = () => {
      const node = frame.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight + 90);
      const percent = Math.max(0, Math.min(100, Math.round((90 - rect.top) / distance * 100)));
      onReadingProgress(percent);
      // Pass real reading progress to the sandboxed mathematics header.
      if (messagePrefix === 'math') {
        node.contentWindow?.postMessage({ type: 'erydu:reading-progress', percent }, '*');
      }
    };
    window.addEventListener('scroll', update, {passive: true, capture: true});
    window.addEventListener('resize', update);
    update();
    return () => { window.removeEventListener('scroll', update, true); window.removeEventListener('resize', update); };
  }, [height, onReadingProgress, messagePrefix]);
  return <iframe ref={frame} data-school-book-frame="1" srcDoc={withSchoolBookBridge(themedMathHtml)} title={title} onLoad={publishTheme} sandbox="allow-scripts allow-modals" referrerPolicy="no-referrer" style={{display:'block',width:'100%',height,border:0,borderRadius:16,background:'transparent'}} />;
}

// Mathematics uses the authenticated lesson payload inside an isolated document.
export default function LessonLayoutRenderer(props) {
  if(props.layout?.theme === 'biolab') return <BioLabLesson key={props.layout.biolab?.lessonId} blocks={props.blocks} layout={props.layout} onReadingProgress={props.onReadingProgress}/>;
  if(props.html==='<div data-physlab="1"></div>')return <PhysicsLesson blocks={props.blocks} layout={props.layout} physicsBook={props.physicsBook} onReadingProgress={props.onReadingProgress}/>;
  const courseMatch=typeof props.html==='string'&&props.html.match(/^<div data-approved-chemistry-course="(lesson-g12-chem-1-[1-4]-[0-9]{2})" data-labs="([01])" data-title="([^"]*)"><\/div>$/);
  if(courseMatch){const parsed=new DOMParser().parseFromString(props.html,'text/html').body.firstElementChild;return <ChemistryFirstLesson key={courseMatch[1]} lessonId={courseMatch[1]} autoLabs={courseMatch[2]==='1'} courseTitle={parsed?.getAttribute('data-title')||''} blocks={props.blocks} onReadingProgress={props.onReadingProgress}/>;}
  const approvedChemistry=typeof props.html==='string'&&props.html.match(/^<div data-approved-chemistry-lesson="(lesson-g12-chem-1-1-0[23])"><\/div>$/);
  if(approvedChemistry)return <ChemistryFirstLesson key={approvedChemistry[1]} lessonId={approvedChemistry[1]} blocks={props.blocks} onReadingProgress={props.onReadingProgress}/>;
  if(props.html==='<div data-approved-chemistry-first="1"></div>')return <ChemistryFirstLesson blocks={props.blocks} onReadingProgress={props.onReadingProgress}/>;
  const mirror = props.blocks?.find(b => b.props?.pdfMirror)?.props?.pdfMirror;
  if (props.html === '<div data-pdf-mirror="arabic-literature"></div>' && mirror && typeof mirror.html === 'string' && typeof mirror.css === 'string' && typeof mirror.js === 'string') {
    return <MathematicsDocument documentHtml={buildPdfMirrorDocument(mirror)} title={mirror.title || 'الأدب والنصوص'} onReadingProgress={props.onReadingProgress} messagePrefix="pdf-mirror" />;
  }
  const match = typeof props.html === 'string' && props.html.match(/^<div data-math-lesson="(lesson-\d{2})"><\/div>/);
  const documentHtml = props.blocks?.find(b => typeof b.props?.mathematicsDocumentHtml === 'string')?.props?.mathematicsDocumentHtml;
  if (!match || !documentHtml) return <StandardLessonLayoutRenderer {...props} />;
  const title = props.blocks?.find(b => b.type === 'heading')?.content?.[0]?.text || 'Mathematics';
  return <MathematicsDocument key={match[1]} documentHtml={documentHtml} title={title} onReadingProgress={props.onReadingProgress} />;
}

