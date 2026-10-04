import { uiText } from "../../lib/uiText.js";
// gameKit.jsx — shared foundation for every Lesson Studio game.
import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { GAME_META } from './gameBlockSchema';
import { useLocale } from '../../contexts/LocaleContext';

export function emitAnswer(onAnswer, payload) {
  if (typeof onAnswer !== 'function') return;
  try { onAnswer(payload.correct, payload); } catch (e) { console.error('[game] onAnswer failed', e); }
}

export const arr = (v) => (Array.isArray(v) ? v : []);
export const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
export const num = (v, d) => { const n = typeof v === 'string' ? parseFloat(v) : v; return Number.isFinite(n) ? n : d; };
export const int = (v, d) => Math.round(num(v, d));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const isRTL = (s) => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(String(s || ''));
export const isImageUrl = (s) => typeof s === 'string' && (/^data:image\//.test(s) || (/^(https?:\/\/|\/)/.test(s.trim()) && /\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(s.trim())));

export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function shuffle(list, seed) { const r = rng(seed); const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function shuffleNotSame(list, seed, key = (x) => x) { if (list.length < 2) return list.slice(); for (let k = 0; k < 10; k++) { const s = shuffle(list, seed + k * 101); if (s.some((x, i) => key(x) !== key(list[i]))) return s; } return list.slice().reverse(); }

const DIGITS = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9','۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9' };
const foldDigits = (s) => s.replace(/[٠-٩۰-۹]/g, (d) => DIGITS[d]);

export function norm(s, strict = false) {
  let t = foldDigits(String(s ?? ''));
  if (strict) return t.normalize('NFC').replace(/\s+/g, ' ').trim();
  t = t.normalize('NFD')
    .replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك').replace(/ٱ/g, 'ا')
    .replace(/["“”«»]/g, '').replace(/\s+/g, ' ').trim()
    .replace(/[.!?؟،,;:]+$/, '');
  return t.toLocaleLowerCase();
}
export function normLetter(c) { const t = norm(c); return t || String(c).toLocaleLowerCase(); }
export const isLetter = (c) => /[\p{L}\p{N}]/u.test(c);

export function parseBlanks(text) {
  const out = []; const s = String(text || ''); const re = /\*([^*\n]+)\*/g;
  let last = 0; let m; let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    const answers = m[1].split('/').map((a) => a.trim()).filter(Boolean);
    if (answers.length) out.push({ blank: true, i: i++, answers, width: Math.max(...answers.map((a) => Array.from(a).length)) });
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out;
}
export function tokenizeMarks(text) {
  const out = []; const s = String(text || ''); const re = /\*([^*\n]+)\*|(\s+)|([^\s*]+)/g; let m;
  while ((m = re.exec(s))) {
    if (m[1] != null) out.push({ w: m[1], target: true });
    else if (m[2] != null) out.push({ space: m[2] });
    else if (/^[\p{P}\p{S}]+$/u.test(m[3])) out.push({ w: m[3], punct: true });
    else out.push({ w: m[3], target: false });
  }
  return out;
}

export const THEMES = {
  check:  { band: 'bg-sky-600',     soft: 'bg-sky-50',     sel: 'border-sky-500 bg-sky-50 text-sky-900',         text: 'text-sky-700',     focus: 'focus:border-sky-500',     ring: 'focus-visible:ring-sky-300',     mark: 'bg-sky-100 ring-sky-400',     hex: '#0284c7', dark: '#075985' },
  words:  { band: 'bg-indigo-600',  soft: 'bg-indigo-50',  sel: 'border-indigo-500 bg-indigo-50 text-indigo-900', text: 'text-indigo-700',  focus: 'focus:border-indigo-500',  ring: 'focus-visible:ring-indigo-300',  mark: 'bg-indigo-100 ring-indigo-400', hex: '#4f46e5', dark: '#3730a3' },
  logic:  { band: 'bg-emerald-600', soft: 'bg-emerald-50', sel: 'border-emerald-500 bg-emerald-50 text-emerald-900', text: 'text-emerald-700', focus: 'focus:border-emerald-500', ring: 'focus-visible:ring-emerald-300', mark: 'bg-emerald-100 ring-emerald-400', hex: '#059669', dark: '#065f46' },
  visual: { band: 'bg-orange-600',  soft: 'bg-orange-50',  sel: 'border-orange-500 bg-orange-50 text-orange-900', text: 'text-orange-700',  focus: 'focus:border-orange-500',  ring: 'focus-visible:ring-orange-300',  mark: 'bg-orange-100 ring-orange-400', hex: '#ea580c', dark: '#9a3412' },
  arcade: { band: 'bg-rose-600',    soft: 'bg-rose-50',    sel: 'border-rose-500 bg-rose-50 text-rose-900',       text: 'text-rose-700',    focus: 'focus:border-rose-500',    ring: 'focus-visible:ring-rose-300',    mark: 'bg-rose-100 ring-rose-400',    hex: '#e11d48', dark: '#9f1239' },
  class:  { band: 'bg-violet-600',  soft: 'bg-violet-50',  sel: 'border-violet-500 bg-violet-50 text-violet-900', text: 'text-violet-700',  focus: 'focus:border-violet-500',  ring: 'focus-visible:ring-violet-300',  mark: 'bg-violet-100 ring-violet-400', hex: '#7c3aed', dark: '#5b21b6' },
};
export const themeOf = (type) => THEMES[GAME_META[type]?.category] || THEMES.words;
export const PALETTE = ['#4f46e5', '#e11d48', '#059669', '#ea580c', '#0284c7', '#7c3aed', '#ca8a04', '#db2777', '#0d9488', '#65a30d'];

let audioCtx = null;
let muted = false;
try { muted = typeof localStorage !== 'undefined' && localStorage.getItem('gb-muted') === '1'; } catch (e) {}
const TUNES = { tap: [[620, 0.04]], pop: [[900, 0.05], [1300, 0.04]], good: [[660, 0.08], [990, 0.14]], bad: [[240, 0.12], [190, 0.16]], win: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.22]] };
export function sfx(kind) {
  if (muted || typeof window === 'undefined') return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    let t = audioCtx.currentTime;
    for (const [f, d] of TUNES[kind] || []) {
      const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
      o.type = kind === 'bad' ? 'square' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(kind === 'bad' ? 0.05 : 0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + d + 0.02);
      t += d;
    }
  } catch (e) {}
}
function SoundToggle() {
  const [m, setM] = useState(muted);
  useEffect(() => { const on = () => setM(muted); window.addEventListener('gb-mute', on); return () => window.removeEventListener('gb-mute', on); }, []);
  const toggle = () => { muted = !muted; try { localStorage.setItem('gb-muted', muted ? '1' : '0'); } catch (e) {} window.dispatchEvent(new Event('gb-mute')); };
  return (
    <button type="button" onClick={toggle} aria-label={m ? uiText("Turn sound on") : uiText("Turn sound off")} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/90 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" />
        {m ? <path d="m17 9 5 5m0-5-5 5" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
      </svg>
    </button>
  );
}

const KIT_CSS = `
.gb-root{font-family:var(--gb-font,inherit)}
.gb-tile{box-shadow:0 4px 0 0 var(--gb-edge,#d4d4d8);transition:transform .07s ease,box-shadow .07s ease,background-color .15s,border-color .15s,opacity .2s}
.gb-tile:active:not(:disabled){transform:translateY(3px);box-shadow:0 1px 0 0 var(--gb-edge,#d4d4d8)}
@keyframes gb-pop{0%{transform:scale(.7);opacity:0}60%{transform:scale(1.06);opacity:1}100%{transform:scale(1)}}
@keyframes gb-shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}
@keyframes gb-fall{0%{transform:translate3d(0,-20px,0) rotate(0);opacity:1}100%{transform:translate3d(var(--dx),460px,0) rotate(600deg);opacity:0}}
@keyframes gb-rise{from{transform:translateY(0)}to{transform:translateY(-540px)}}
@keyframes gb-burst{to{transform:scale(1.7);opacity:0}}
@keyframes gb-float-up{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-44px);opacity:0}}
@keyframes gb-ping{0%{transform:translate(-50%,-50%) scale(.4);opacity:1}100%{transform:translate(-50%,-50%) scale(1.8);opacity:0}}
@keyframes gb-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.7)}50%{box-shadow:0 0 0 12px rgba(255,255,255,0)}}
.gb-pop{animation:gb-pop .32s cubic-bezier(.2,.9,.3,1.3) both}
.gb-shake{animation:gb-shake .4s both}
.gb-burst{animation:gb-burst .22s ease-out forwards}
.gb-float-up{animation:gb-float-up .9s ease-out forwards}
.gb-ping{animation:gb-ping .7s ease-out forwards}
.gb-pulse{animation:gb-pulse 1.2s infinite}
.gb-persp{perspective:900px}
.gb-card{transform-style:preserve-3d;transition:transform .45s cubic-bezier(.3,.7,.3,1)}
.gb-card.is-open{transform:rotateY(180deg)}
.gb-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.gb-face-front{transform:rotateY(180deg)}
.gb-range{accent-color:var(--gb-accent)}
@media (prefers-reduced-motion:reduce){.gb-pop,.gb-shake,.gb-pulse{animation:none}.gb-card{transition:none}}`;

export function useKitStyles() {
  useEffect(() => {
    if (document.getElementById('gb-kit-css')) return;
    const s = document.createElement('style'); s.id = 'gb-kit-css'; s.textContent = KIT_CSS;
    document.head.appendChild(s);
  }, []);
}

export function Tile({ state = 'idle', theme = THEMES.words, className = '', style, children, ...rest }) {
  const map = {
    idle: ['border-line bg-surface text-ink hover:border-line', '#d4d4d8'],
    sel: [theme.sel, theme.hex],
    ok: ['border-emerald-500 bg-emerald-50 text-emerald-800', '#059669'],
    bad: ['border-rose-500 bg-rose-50 text-rose-800', '#e11d48'],
    miss: ['border-amber-400 bg-amber-50 text-amber-900', '#d97706'],
    used: ['border-line bg-raised text-mute', '#e4e4e7'],
    solid: [`${theme.band} border-transparent text-white`, theme.dark],
    soft: ['border-line bg-paper text-ink hover:bg-surface', '#d4d4d8'],
  };
  const [cls, edge] = map[state] || map.idle;
  return (
    <button type="button" className={`gb-tile select-none rounded-xl border-2 font-semibold outline-none focus-visible:ring-4 ${theme.ring} disabled:cursor-default ${cls} ${className}`} style={{ '--gb-edge': edge, ...style }} {...rest}>
      {children}
    </button>
  );
}
export const PrimaryBtn = ({ theme, disabled, className = '', ...p }) => <Tile theme={theme} state="solid" disabled={disabled} className={`px-5 py-2 text-sm ${disabled ? 'opacity-40' : ''} ${className}`} {...p} />;
export const GhostBtn = ({ className = '', ...p }) => <Tile state="soft" className={`px-4 py-2 text-sm ${className}`} {...p} />;
export const Stat = ({ children, label }) => <span className="whitespace-nowrap rounded-full bg-white/20 px-2.5 py-1 text-sm font-bold tabular-nums" title={label} aria-label={label}>{children}</span>;
export const Hint = ({ children }) => (children ? <p dir="auto" className="mb-3 text-sm text-slate">{children}</p> : null);
export function Media({ v, className = '' }) {
  if (isImageUrl(v)) return <img src={v} alt="" draggable={false} className={`max-h-full max-w-full rounded-lg object-contain ${className}`} />;
  return <span dir="auto" className={className}>{v}</span>;
}
export function Heart({ on }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className={on ? 'text-white' : 'text-white/30'}><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.9 3.7 4.3 7.3C19.5 16.4 12 21 12 21z" /></svg>;
}
function Star({ on }) {
  return <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill={on ? '#f59e0b' : '#e4e4e7'} stroke={on ? '#b45309' : '#d4d4d8'} strokeWidth="1.2" strokeLinejoin="round" /></svg>;
}

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.35, dur: 1.3 + Math.random() * 1.1, dx: `${Math.round((Math.random() - 0.5) * 120)}px`, color: PALETTE[i % PALETTE.length], w: 6 + Math.random() * 6 })), []);
  return <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">{bits.map((b, i) => <span key={i} style={{ position: 'absolute', top: 0, left: `${b.left}%`, width: b.w, height: b.w * 0.55, background: b.color, borderRadius: 2, '--dx': b.dx, animation: `gb-fall ${b.dur}s ${b.delay}s ease-in forwards` }} />)}</div>;
}

function ResultBar({ result, theme, onRetry, onReveal }) {
  const { t } = useLocale();
  const { score, max, ratio, note } = result;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio > 0 ? 1 : 0;
  const msg = ['Keep practising', 'Good try', 'Great work', 'Perfect!'][stars];
  return (
    <div className="gb-pop flex flex-wrap items-center gap-3 border-t border-line bg-paper px-4 py-3" role="status">
      <div className="flex" aria-label={`${stars} of 3 stars`}>{[0, 1, 2].map((i) => <Star key={i} on={i < stars} />)}</div>
      <div className="min-w-0 flex-1">
        <div className="font-bold text-ink">{msg}</div>
        <div className="text-sm text-slate" dir="auto"><span className="tabular-nums">{Math.round(score * 10) / 10} / {max}</span>{note ? <span className="block">{note}</span> : null}</div>
      </div>
      {onReveal && <GhostBtn onClick={onReveal}>{t('game.showAnswers')}</GhostBtn>}
      {onRetry && <PrimaryBtn theme={theme} onClick={onRetry}>{t('game.playAgain')}</PrimaryBtn>}
    </div>
  );
}

export function GameShell({ type, title, stats, children, footer, result, onRetry, onReveal, bodyClass = 'p-4 sm:p-5' }) {
  useKitStyles();
  const meta = GAME_META[type] || {};
  const theme = themeOf(type);
  return (
    <section className="gb-root relative overflow-hidden rounded-2xl border border-line bg-surface text-ink">
      <header className={`${theme.band} flex items-center gap-3 px-4 py-3 text-white`}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-xl" aria-hidden="true">{meta.icon}</span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-white/80">{meta.label}</div>
          <h3 className="truncate text-lg font-bold leading-tight" dir="auto">{title || meta.label}</h3>
        </div>
        {stats ? <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">{stats}</div> : null}
        <SoundToggle />
      </header>
      <div className={bodyClass}>{children}</div>
      {result ? <ResultBar result={result} theme={theme} onRetry={onRetry} onReveal={onReveal} /> : null}
      {!result && footer ? <footer className="flex flex-wrap items-center gap-2 border-t border-line bg-paper px-4 py-3">{footer}</footer> : null}
      {result && result.ratio >= 0.999 ? <Confetti /> : null}
    </section>
  );
}

export function Empty({ type, text = 'Add content to this game in the editor.' }) {
  return <GameShell type={type}><p className="rounded-xl border-2 border-dashed border-line p-6 text-center text-sm text-slate">{text}</p></GameShell>;
}

export function useResult(onAnswer) {
  const [result, setResult] = useState(null);
  const finish = useCallback((score, max, extra = {}) => {
    const ratio = max > 0 ? clamp(score / max, 0, 1) : 1;
    setResult({ score, max, ratio, ...extra });
    sfx(ratio >= 0.999 ? 'win' : ratio >= 0.5 ? 'good' : 'bad');
    emitAnswer(onAnswer, { correct: ratio >= 0.999, score, max, ratio, ...extra });
  }, [onAnswer]);
  return { result, finish };
}

export function useTimers() {
  const ids = useRef([]);
  useEffect(() => () => ids.current.forEach(clearTimeout), []);
  return useMemo(() => ({ set: (fn, ms) => { const id = setTimeout(fn, ms); ids.current.push(id); return id; } }), []);
}

export function useDragDrop({ onDrop, onTap, theme = THEMES.words }) {
  const [drag, setDrag] = useState(null);
  const ref = useRef(null);
  const cb = useRef({ onDrop, onTap });
  cb.current = { onDrop, onTap };
  const active = !!drag;
  useEffect(() => {
    if (!active) return undefined;
    const move = (e) => {
      const d = ref.current; if (!d) return;
      const moved = d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6;
      ref.current = { ...d, x: e.clientX, y: e.clientY, moved };
      setDrag(ref.current);
      if (moved) {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const over = el && el.closest ? el.closest('[data-drop]') : null;
        const key = over ? over.getAttribute('data-drop') : null;
        if (key !== d.over) { ref.current.over = key; setDrag({ ...ref.current }); }
      }
    };
    const up = (e) => {
      const d = ref.current; ref.current = null; setDrag(null);
      if (!d) return;
      if (!d.moved) { cb.current.onTap?.(d.id); return; }
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const target = el && el.closest ? el.closest('[data-drop]') : null;
      cb.current.onDrop?.(d.id, target ? target.getAttribute('data-drop') : null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, [active]);
  const start = (e, id, label) => {
    if (e.button != null && e.button !== 0) return;
    ref.current = { id, label, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, moved: false, over: null };
    setDrag(ref.current);
  };
  const ghost = drag && drag.moved && typeof document !== 'undefined'
    ? createPortal(<div className="gb-root pointer-events-none fixed z-[9999] rounded-xl border-2 bg-surface px-3 py-1.5 font-semibold text-ink shadow-xl" style={{ left: drag.x, top: drag.y, transform: 'translate(-50%,-60%) rotate(-3deg)', borderColor: theme.hex }} dir="auto">{drag.label}</div>, document.body)
    : null;
  return { start, ghost, draggingId: drag && drag.moved ? drag.id : null, over: drag && drag.moved ? drag.over : null };
}

class GameErrorBoundary extends Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(e) { console.error('[game block]', e); }
  render() { if (this.state.err) return <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{uiText("This game couldn't load. Check its content in the editor.")}</div>; return this.props.children; }
}
const propsKey = (p) => { try { return String(hashStr(JSON.stringify(p || {}))); } catch (e) { return '0'; } };

export function makeGame(Inner, name) {
  function GameBlock({ props, onAnswer, locked }) {
    const [round, setRound] = useState(0);
    const pk = propsKey(props);
    const replay = useCallback(() => setRound((r) => r + 1), []);
    return <GameErrorBoundary key={pk}><Inner key={`${round}:${pk}`} props={props || {}} onAnswer={onAnswer} locked={!!locked} replay={locked ? null : replay} seed={hashStr(`${round}:${pk}`)} /></GameErrorBoundary>;
  }
  GameBlock.displayName = name;
  return GameBlock;
}
