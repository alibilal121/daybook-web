import { cn } from '../../lib/utils';
import { OptionIllustration, optionVisual } from './OptionIllustration';
import './optionIllustrations.css';

// ─── Single option card ────────────────────────────
function OptionCard({
  text,
  visual,
  shortcut,
  selected,
  revealedCorrect,
  status,        // 'none' | 'correct' | 'wrong'
  disabled,
  onClick,
}) {
  const isCorrect = status === 'correct' && selected;
  const isWrong = status === 'wrong' && selected;
  const isSelected = selected && status === 'none';
  const isRevealedCorrect = revealedCorrect && status === 'wrong' && !selected;
  const isIdle = !isCorrect && !isWrong && !isSelected && !isRevealedCorrect;
  // After checking, options that weren't picked fade back so the result is the focus.
  const isDimmed = status !== 'none' && !selected && !isRevealedCorrect;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={!!selected}
      className={cn(
        visual && 'option-card-illustrated',
        'relative w-full rounded-2xl border-2 px-4 py-4 text-start lg:px-5 lg:py-5',
        'text-base font-bold transition-all duration-150 lg:text-lg',
        'active:translate-y-[2px] disabled:cursor-default',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2',
        // Tactile bottom edge
        'shadow-[0_3px_0_0_rgba(0,0,0,0.08)]',

        isIdle && 'border-line bg-surface text-ink hover:border-emerald-300 hover:bg-emerald-50/40 active:shadow-[0_1px_0_0_rgba(0,0,0,0.08)]',
        isIdle && isDimmed && 'opacity-60 hover:border-line hover:bg-surface',

        isSelected && 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/50 text-ink shadow-[0_3px_0_0_#10b981]',
        isCorrect && 'translate-y-[3px] border-emerald-500 bg-emerald-100 dark:bg-emerald-900/50 text-ink shadow-none',
        isWrong && 'translate-y-[3px] border-rose-500 bg-rose-100 dark:bg-rose-950/40 text-ink shadow-none',
        isRevealedCorrect && 'border-emerald-500 bg-emerald-100 dark:bg-emerald-900/50 text-ink ring-1 ring-emerald-500',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <OptionIllustration visual={visual} />
        <span className="flex-1 text-start [unicode-bidi:plaintext]" dir="auto">{text}</span>
        <span
          aria-hidden="true"
          className={cn(
            'order-first flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-extrabold tabular-nums transition-colors',
            isSelected && 'border-emerald-500 bg-emerald-500 text-white',
            isCorrect && 'border-emerald-600 bg-emerald-600 text-white',
            isWrong && 'border-rose-500 bg-rose-500 text-white',
            isIdle && 'border-line bg-paper text-slate',
            isRevealedCorrect && 'border-emerald-600 bg-emerald-600 text-white',
          )}
        >
          {isCorrect || isRevealedCorrect ? '✓' : isWrong ? '✕' : shortcut}
        </span>
      </div>
    </button>
  );
}

// ─── Challenge grid ────────────────────────────────
export function Challenge({ options, onSelect, status, selectedOption, disabled, type, illustrate = false, correctOption = null }) {
  const visuals = (options || []).map(option => optionVisual(typeof option === 'string' ? option : option?.text));
  // Give every choice equal visual support; never illustrate only the answer.
  const showPictures = illustrate && visuals.length > 0 && visuals.every(Boolean);
  // 2 columns for short answers, 1 column for long ones
  const isWide = type === 'ASSIST' || (options || []).some((o) => {
    const t = typeof o === 'string' ? o : o?.text || '';
    return t.length > 22;
  });

  return (
    <div role="group" className={cn('grid gap-3', isWide ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
      {(options || []).map((option, i) => {
        const id = option?.id ?? i;
        const text = typeof option === 'string' ? option : option?.text ?? '';
        const isSelected = selectedOption === id;

        return (
          <OptionCard
            key={id}
            text={text}
            visual={showPictures ? visuals[i] : null}
            shortcut={String(i + 1)}
            selected={isSelected}
            status={status}
            disabled={disabled}
            onClick={() => onSelect(id)}
          />
        );
      })}
    </div>
  );
}
