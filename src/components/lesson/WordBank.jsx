import { cn } from '../../lib/utils';
import { useLocale } from '../../contexts/LocaleContext';
import { tOr } from '../../lib/tOr';

// Right-to-left scripts (Arabic, Hebrew, ...). The app itself may be right-to-left (Arabic UI) while the
// words being practised read left to right (Chinese, English), so the tile rows follow the WORDS, not the page.
const RTL_SCRIPT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

/**
 * Duolingo-style word bank exercise.
 * Props:
 *   options  — array of words/characters to choose from (strings)
 *   answer   — array of indices into options, in the order the user placed them
 *   onChange — callback with the new answer array
 *   status   — 'none' | 'correct' | 'wrong'
 *   disabled — true after checking
 */
export function WordBank({ options, answer, onChange, status, disabled, onPronounce }) {
  const { t } = useLocale();
  const usedIndices = new Set(answer);
  const dir = options.some((w) => RTL_SCRIPT.test(String(w))) ? 'rtl' : 'ltr';

  const addChip = (idx) => {
    if (disabled || usedIndices.has(idx)) return;
    onPronounce?.(idx);
    onChange([...answer, idx]);
  };

  const removeChip = (position) => {
    if (disabled) return;
    onPronounce?.(answer[position]);
    const next = [...answer];
    next.splice(position, 1);
    onChange(next);
  };

  // Color feedback
  const zoneClass = cn(
    'min-h-[72px] rounded-2xl border-2 border-dashed p-3 flex flex-wrap gap-2 items-start',
    status === 'correct' && 'border-emerald-500 bg-emerald-50',
    status === 'wrong' && 'border-rose-400 bg-rose-50',
    status === 'none' && 'border-line bg-paper'
  );

  const chipBase =
    'px-3 py-2 rounded-xl border-2 font-bold text-base transition select-none shadow-[0_2px_0_0_rgba(0,0,0,0.08)]';

  return (
    <div className="space-y-4">
      {/* Answer zone */}
      <div className={zoneClass} dir={dir}>
        {answer.length === 0 ? (
          <span className="text-slate text-sm font-bold py-3 px-2">
            {tOr(t, 'lesson.wordBankHint', 'Tap words below to build the sentence')}
          </span>
        ) : (
          answer.map((idx, pos) => (
            <button
              key={`${idx}-${pos}`}
              type="button"
              disabled={disabled}
              onClick={() => removeChip(pos)}
              className={cn(
                chipBase,
                'bg-white border-line text-ink hover:bg-zinc-50 active:translate-y-[2px]',
                status === 'correct' && 'border-emerald-500 bg-white',
                status === 'wrong' && 'border-rose-400 bg-white'
              )}
            >
              {options[idx]}
            </button>
          ))
        )}
      </div>

      {/* Divider / hint */}
      <div className="text-center text-[11px] uppercase tracking-widest font-extrabold text-slate">
        {tOr(t, 'lesson.wordBank', 'Word bank')}
      </div>

      {/* Chips zone */}
      <div className="flex flex-wrap gap-2 justify-center" dir={dir}>
        {options.map((word, idx) => {
          const used = usedIndices.has(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || used}
              onClick={() => addChip(idx)}
              className={cn(
                chipBase,
                used
                  ? 'bg-zinc-100 border-zinc-100 text-zinc-300 cursor-not-allowed shadow-none'
                  : 'bg-white border-line text-ink hover:bg-zinc-50 active:translate-y-[2px]'
              )}
            >
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
}
