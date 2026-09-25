import { useEffect, useCallback } from 'react';
import { playAudio } from '../../lib/audio';
import { cn } from '../../lib/utils';

export function Card({
  id, text, imageSrc, audioSrc, shortcut,
  selected, onClick, status, disabled, type,
}) {
  useEffect(() => {
    if (selected && audioSrc) {
      playAudio(audioSrc, 1);
    }
  }, [selected, audioSrc]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === String(shortcut) && !disabled) onClick();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [shortcut, disabled, onClick]);

  const handleClick = useCallback(() => {
    if (disabled) return;
    onClick();
  }, [disabled, onClick]);

  return (
    <div
      onClick={handleClick}
      className={cn(
        'h-full cursor-pointer rounded-2xl border-2 border-line border-b-4 p-4',
        'hover:bg-black/5 active:border-b-2 active:translate-y-0.5 transition-all',
        'lg:p-6',
        selected && !status && 'border-sky-300 bg-sky-100 hover:bg-sky-100',
        selected && status === 'correct' && 'border-green-300 bg-green-100 hover:bg-green-100',
        selected && status === 'wrong' && 'border-rose-300 bg-rose-100 hover:bg-rose-100',
        disabled && 'pointer-events-none',
        type === 'ASSIST' && 'w-full lg:p-3'
      )}
    >
      {imageSrc && (
        <div className="relative mb-4 aspect-square max-h-[80px] w-full lg:max-h-[150px]">
          <img src={imageSrc} alt={text} className="w-full h-full object-contain" />
        </div>
      )}

      <div className={cn(
        'flex items-center justify-between gap-2',
        type === 'ASSIST' && 'flex-row-reverse'
      )}>
        {type === 'ASSIST' && <div aria-hidden />}

        <p className={cn(
          'text-sm font-bold text-neutral-600 lg:text-base',
          selected && 'text-sky-500',
          selected && status === 'correct' && 'text-green-500',
          selected && status === 'wrong' && 'text-rose-500'
        )}>
          {text}
        </p>

        <div className={cn(
          'flex h-[20px] w-[20px] items-center justify-center rounded-lg border-2 text-xs font-extrabold text-neutral-400',
          'lg:h-[30px] lg:w-[30px] lg:text-[15px] shrink-0',
          selected && 'border-sky-300 text-sky-500',
          selected && status === 'correct' && 'border-green-500 text-green-500',
          selected && status === 'wrong' && 'border-rose-500 text-rose-500'
        )}>
          {shortcut}
        </div>
      </div>
    </div>
  );
}
