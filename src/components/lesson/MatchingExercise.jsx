import { useMemo, useState } from 'react';
import { cn } from '../../lib/utils';
import { sounds } from '../../lib/sounds';

/**
 * Tap-to-pair matching exercise.
 * `options` is the flat [left1, right1, left2, right2, …] array the API
 * stores (same format Flutter's MatchingExercise reads). Wrong taps shake
 * but cost nothing; `onComplete(true)` fires once every pair is matched.
 */
export function MatchingExercise({ options = [], onComplete, disabled }) {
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

  const [pickedLeft, setPickedLeft] = useState(null);
  const [matched, setMatched] = useState(() => new Set());
  const [wrongRight, setWrongRight] = useState(null);

  const tapRight = (id) => {
    if (disabled || pickedLeft === null || matched.has(id)) return;
    if (id === pickedLeft) {
      const next = new Set(matched).add(id);
      setMatched(next);
      setPickedLeft(null);
      sounds.correct();
      if (next.size === pairs.length) setTimeout(() => onComplete?.(true), 400);
    } else {
      setWrongRight(id);
      setTimeout(() => setWrongRight(null), 450);
    }
  };

  const cell = 'w-full rounded-2xl border-2 px-4 py-3 font-bold text-lg transition shadow-[0_3px_0_0_rgba(0,0,0,0.08)] disabled:cursor-default';

  return (
    <div className="mx-auto grid max-w-[560px] grid-cols-2 gap-3">
      <div className="space-y-3">
        {pairs.map((p) => (
          <button
            key={`l${p.id}`}
            type="button"
            disabled={disabled || matched.has(p.id)}
            onClick={() => setPickedLeft(p.id)}
            className={cn(
              cell,
              matched.has(p.id) && 'border-emerald-300 bg-emerald-50 text-emerald-600 opacity-60 shadow-none',
              !matched.has(p.id) && pickedLeft === p.id && 'border-sky-500 bg-sky-50 text-sky-700',
              !matched.has(p.id) && pickedLeft !== p.id && 'border-line bg-white text-ink hover:bg-paper',
            )}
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
              onClick={() => tapRight(id)}
              className={cn(
                cell,
                'text-base',
                matched.has(id) && 'border-emerald-300 bg-emerald-50 text-emerald-600 opacity-60 shadow-none',
                wrongRight === id && 'border-rose-400 bg-rose-50 text-rose-700',
                !matched.has(id) && wrongRight !== id && 'border-line bg-white text-ink hover:bg-paper',
              )}
            >
              {p.right}
            </button>
          );
        })}
      </div>
    </div>
  );
}
