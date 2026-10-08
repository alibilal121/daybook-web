import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RotateCcw, SkipBack, SkipForward, Turtle, Languages, Captions, AlignLeft, Loader2,
} from 'lucide-react';
import ClipPlayer from './ClipPlayer';
import HighlightedText from './HighlightedText';
import { searchClips, getClipSegment, RTL_LANGS } from '../../lib/clips';
import { useLocale } from '../../contexts/LocaleContext';
import { cn } from '../../lib/utils';

const PREFS_KEY = 'daybook:hear-it-prefs';
function loadPrefs() {
  try { return { translation: true, romanization: true, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; }
  catch { return { translation: true, romanization: true }; }
}

/**
 * Search results for one word/phrase as a player you step through:
 * the clip plays from the moment the word is said and stops at the end
 * of the sentence. Keyboard: Space/R replay · ←/→ previous/next · S slow.
 */
export default function HearItPanel({ query, lang, compact = false }) {
  const { t } = useLocale();
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };
  const [data, setData] = useState(null); // { total, items, next_offset }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [i, setI] = useState(0);
  const [slow, setSlow] = useState(false);
  const [prefs, setPrefs] = useState(loadPrefs);
  const [context, setContext] = useState(null);
  const player = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!query?.trim()) { setData(null); return undefined; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setI(0);
    setContext(null);
    searchClips(query, lang)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e?.response?.status === 429 ? 'rate' : 'fail'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [query, lang]);

  const items = data?.items || [];
  const clip = items[i];

  const togglePref = (k) => setPrefs((p) => {
    const next = { ...p, [k]: !p[k] };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  });

  const loadMore = useCallback(async () => {
    if (data?.next_offset == null) return;
    const more = await searchClips(query, lang, { offset: data.next_offset }).catch(() => null);
    if (more) setData((d) => ({ ...more, items: [...d.items, ...more.items] }));
  }, [data, query, lang]);

  const go = useCallback((delta) => {
    setContext(null);
    setI((cur) => {
      const next = cur + delta;
      if (next >= items.length - 2) loadMore();
      return Math.max(0, Math.min(items.length - 1, next));
    });
  }, [items.length, loadMore]);

  const showContext = async () => {
    if (!clip) return;
    if (context?.id === clip.id) { setContext(null); return; }
    const seg = await getClipSegment(clip.id, 2).catch(() => null);
    if (seg) setContext({ id: clip.id, ...seg.context });
  };

  // Keyboard shortcuts while the panel is on screen (not while typing).
  useEffect(() => {
    const onKey = (e) => {
      if (/input|textarea|select/i.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(RTL_LANGS.has(lang) ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(RTL_LANGS.has(lang) ? 1 : -1); }
      else if (e.key === ' ' || e.key.toLowerCase() === 'r') { e.preventDefault(); player.current?.replay(); }
      else if (e.key.toLowerCase() === 's') setSlow((s) => !s);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, lang]);

  if (!query?.trim()) return null;
  if (loading && !data) {
    return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>;
  }
  if (error) {
    return (
      <p className="py-10 text-center font-bold text-slate">
        {error === 'rate' ? tr('hearIt.slowDown', 'Too many searches — wait a moment.') : tr('hearIt.error', 'Could not load clips. Try again.')}
      </p>
    );
  }
  if (!items.length) {
    return (
      <div className="py-12 text-center">
        <div className="mb-3 text-5xl">🎬</div>
        <p className="font-extrabold text-ink">{tr('hearIt.noResults', 'No clips yet for')} “{query}”</p>
        <p className="mt-1 text-sm font-bold text-slate">{tr('hearIt.noResultsHint', 'We add new videos regularly — try another word.')}</p>
      </div>
    );
  }

  const rtl = RTL_LANGS.has(clip.video.lang);
  const btn = 'flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border-2 border-line bg-surface px-3 text-sm font-extrabold text-ink transition hover:bg-paper active:translate-y-[1px] disabled:opacity-40';

  return (
    <section ref={rootRef} aria-label={tr('hearIt.title', 'Hear it')} className={cn('mx-auto w-full', compact ? 'max-w-[640px]' : 'max-w-[860px]')}>
      <ClipPlayer
        ref={player}
        video={clip.video}
        startMs={clip.start_ms}
        endMs={clip.end_ms}
        rate={slow ? 0.75 : 1}
      />

      {/* Caption */}
      <div className="mt-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-center" aria-live="polite">
        <p dir={rtl ? 'rtl' : 'auto'} className="text-xl font-extrabold leading-relaxed text-ink lg:text-2xl">
          <HighlightedText text={clip.text} ranges={clip.highlight} />
        </p>
        {prefs.romanization && clip.romanization && (
          <p className="mt-1 text-sm font-bold text-slate">{clip.romanization}</p>
        )}
        {prefs.translation && clip.translation && (
          <p className="mt-1 text-sm font-bold text-emerald-700" dir="auto">{clip.translation}</p>
        )}
        {context?.id === clip.id && (
          <div className="mt-3 space-y-1 border-t border-line pt-3 text-start text-sm font-bold text-slate" dir={rtl ? 'rtl' : 'auto'}>
            {context.before?.map((c) => <p key={c.id} className="opacity-70">{c.text}</p>)}
            <p className="text-ink">{clip.text}</p>
            {context.after?.map((c) => <p key={c.id} className="opacity-70">{c.text}</p>)}
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button type="button" className={btn} onClick={() => go(-1)} disabled={i === 0} aria-label={tr('hearIt.previous', 'Previous clip')}>
          <SkipBack size={18} />
        </button>
        <button type="button" className={cn(btn, 'border-emerald-500 bg-emerald-50 text-emerald-700')} onClick={() => player.current?.replay()}>
          <RotateCcw size={18} /> {tr('hearIt.replay', 'Replay')}
        </button>
        <button
          type="button"
          className={cn(btn, slow && 'border-sky-500 bg-sky-50 text-sky-700')}
          onClick={() => setSlow((s) => !s)}
          aria-pressed={slow}
        >
          <Turtle size={18} /> 0.75×
        </button>
        <button type="button" className={btn} onClick={() => go(1)} disabled={i >= items.length - 1} aria-label={tr('hearIt.next', 'Next clip')}>
          <SkipForward size={18} />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
        <span className="text-slate">{i + 1} / {data.total}</span>
        <Toggle on={prefs.translation} onClick={() => togglePref('translation')} icon={Languages} label={tr('hearIt.translation', 'Translation')} />
        <Toggle on={prefs.romanization} onClick={() => togglePref('romanization')} icon={Captions} label={tr('hearIt.romanization', 'Pinyin / reading')} />
        <Toggle on={context?.id === clip.id} onClick={showContext} icon={AlignLeft} label={tr('hearIt.context', 'More context')} />
      </div>

      {!compact && (
        <p className="mt-3 text-center text-[11px] font-bold text-slate">
          {clip.video.title}{clip.video.speaker ? ` · ${clip.video.speaker}` : ''}{clip.video.accent ? ` · ${clip.video.accent}` : ''}
        </p>
      )}
    </section>
  );
}

function Toggle({ on, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        'flex items-center gap-1 rounded-full border px-2.5 py-1 transition',
        on ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-line bg-surface text-slate hover:text-ink',
      )}
    >
      <Icon size={13} /> {label}
    </button>
  );
}
