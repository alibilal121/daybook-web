import { useMemo, useState } from 'react';
import { cn } from '../../lib/utils';
import { sounds } from '../../lib/sounds';

/**
 * Tap-to-pair matching exercise: tap any card, then its partner on the other side.
 * `options` is the flat [left1, right1, left2, right2, …] array the API
 * stores (same format Flutter's MatchingExercise reads). Wrong taps shake
 * but cost nothing; `onComplete(true)` fires once every pair is matched.
 */
export function MatchingExercise({ options = [], onComplete, disabled, onPronounce }) {
  const pairs = useMemo(() => {
    const out = [];
    for (let i = 0; i + 1 < options.length; i += 2) out.push({ id: i / 2, left: options[i], right: options[i + 1] });
    return out;
  }, [options]);

  const rights = useMemo(() => {
    const a = pairs.map((p) => p.id);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }, [pairs]);

  // The learner can start from either column: `picked` is the first card tapped.
  // Tapping a card on the other side makes the pair; tapping the same side switches the pick;
  // tapping the picked card again drops it.
  const [picked, setPicked] = useState(null); // { side: 'l' | 'r', id }
  const [matched, setMatched] = useState(() => new Set());
  const [wrong, setWrong] = useState(null); // { l, r } flashed red for a moment

  const tap = (side, id) => {
    if (disabled || matched.has(id) || wrong) return;
    if (side === 'l') onPronounce?.(id * 2);
    if (!picked || picked.side === side) {
      setPicked(picked && picked.side === side && picked.id === id ? null : { side, id });
      return;
    }
    const l = side === 'l' ? id : picked.id;
    const r = side === 'r' ? id : picked.id;
    setPicked(null);
    if (l === r) {
      const next = new Set(matched).add(l);
      setMatched(next);
      sounds.correct();
      if (next.size === pairs.length) setTimeout(() => onComplete?.(true), 400);
    } else {
      setWrong({ l, r });
      setTimeout(() => setWrong(null), 450);
    }
  };

  const cell = 'w-full rounded-2xl border-2 px-4 py-3 font-bold text-lg transition shadow-[0_3px_0_0_rgba(0,0,0,0.08)] disabled:cursor-default';
  const look = (side, id) => {
    if (matched.has(id)) return 'border-emerald-300 bg-emerald-50 text-emerald-600 opacity-60 shadow-none';
    if (wrong && wrong[side] === id) return 'border-rose-400 bg-rose-50 text-rose-700';
    if (picked && picked.side === side && picked.id === id) return 'border-sky-500 bg-sky-50 text-sky-700';
    return 'border-line bg-surface text-ink hover:bg-paper';
  };

  return (
    <div className="mx-auto grid max-w-[560px] grid-cols-2 gap-3">
      <div className="space-y-3">
        {pairs.map((p) => (
          <button
            key={`l${p.id}`}
            type="button"
            disabled={disabled || matched.has(p.id)}
            aria-pressed={!!picked && picked.side === 'l' && picked.id === p.id}
            onClick={() => tap('l', p.id)}
            className={cn(cell, look('l', p.id))}
          >
            {p.left}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {rights.map((id) => {
          const p = pairs[id];
          return (
            <button
              key={`r${id}`}
              type="button"
              disabled={disabled || matched.has(id)}
              aria-pressed={!!picked && picked.side === 'r' && picked.id === id}
              onClick={() => tap('r', id)}
              className={cn(cell, 'text-base', look('r', id))}
            >
              {p.right}
            </button>
          );
        })}
      </div>
    </div>
  );
}
