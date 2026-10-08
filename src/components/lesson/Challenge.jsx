import { cn } from '../../lib/utils';
import { OptionIllustration, optionVisual } from './OptionIllustration';
import './optionIllustrations.css';

// ─── Single option card ────────────────────────────
function OptionCard({
  text,
  visual,
  shortcut,
  selected,
  status,        // 'none' | 'correct' | 'wrong'
  disabled,
  onClick,
}) {
  const isCorrect = status === 'correct' && selected;
  const isWrong = status === 'wrong' && selected;
  const isSelected = selected && status === 'none';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        visual && 'option-card-illustrated',
        'relative w-full text-left rounded-2xl border-2 px-4 py-4 lg:px-5 lg:py-5',
        'font-bold text-base lg:text-lg transition-all duration-150',
        'active:translate-y-[2px] disabled:cursor-default',
        // Bottom edge for 3D feel
        'shadow-[0_3px_0_0_rgba(0,0,0,0.08)]',

        // Default
        !isCorrect && !isWrong && !isSelected &&
          'bg-surface border-line text-ink hover:bg-paper active:shadow-[0_1px_0_0_rgba(0,0,0,0.08)]',

        // Selected (before checking)
        isSelected &&
          'bg-emerald-50 border-emerald-500 text-emerald-700',

        // Correct
        isCorrect &&
          'bg-emerald-100 border-emerald-500 text-emerald-700 shadow-none translate-y-[3px]',

        // Wrong
        isWrong &&
          'bg-rose-100 border-rose-500 text-rose-700 shadow-none translate-y-[3px]'
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <OptionIllustration visual={visual} />
        <span className="flex-1" dir="auto">{text}</span>
        <span
          className={cn(
            'shrink-0 w-6 h-6 lg:w-7 lg:h-7 rounded-md border-2 text-xs font-extrabold',
            'flex items-center justify-center',
            isCorrect && 'border-emerald-500 bg-emerald-500 text-white',
            isWrong && 'border-rose-500 bg-rose-500 text-white',
            !isCorrect && !isWrong && 'border-line text-slate'
          )}
        >
          {shortcut}
        </span>
      </div>
    </button>
  );
}

// ─── Challenge grid ────────────────────────────────
export function Challenge({ options, onSelect, status, selectedOption, disabled, type, illustrate = false }) {
  const visuals = (options || []).map(option => optionVisual(typeof option === 'string' ? option : option?.text));
  // Give every choice equal visual support; never illustrate only the answer.
  const showPictures = illustrate && visuals.length > 0 && visuals.every(Boolean);
  // 2 columns for short answers, 1 column for long ones
  const isWide = type === 'ASSIST' || (options || []).some((o) => {
    const t = typeof o === 'string' ? o : o?.text || '';
    return t.length > 22;
  });

  return (
    <div className={cn('grid gap-3', isWide ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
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
