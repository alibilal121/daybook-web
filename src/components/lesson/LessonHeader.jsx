import { EryduArt } from '../ui/EryduArt';
import { X, Heart, Infinity as InfinityIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { useLocale } from '../../contexts/LocaleContext';
export function LessonHeader({ hearts = 5, percentage = 0, hasActiveSubscription = false }) {
  const { t } = useLocale();
  const nav = useNavigate();
  const pct = Math.min(100, Math.max(0, percentage));

  return (
    <header className="mx-auto w-full max-w-[1140px] lg:max-w-7xl px-4 lg:px-8 pt-5 lg:pt-8">
      <div className="flex items-center gap-4 lg:gap-6">

        {/* Close button */}
        <button
          onClick={() => {
            if (window.confirm(t('auto.quit_lesson_progress_will_be_lost'))) nav(-1);
          }}
          className="shrink-0 w-9 h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center
                     text-slate hover:bg-paper active:scale-95 transition"
          aria-label={t('auto.close_lesson')}
        >
          <X className="w-5 h-5 lg:w-6 lg:h-6 stroke-[3]" />
        </button>

        {/* Progress bar */}
        <div className="flex-1 h-4 lg:h-5 bg-line rounded-full overflow-hidden relative">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out relative"
            style={{ width: `${pct}%` }}
          >
            {/* Shine highlight */}
            <div className="absolute inset-x-0 top-0 h-1/3 bg-white/30 rounded-t-full" />
          </div>
        </div>

        {/* Hearts */}
        <div className="shrink-0 flex items-center gap-1.5 text-rose-500">
          <EryduArt name="heart" size={26} alt="Hearts" />
          {hasActiveSubscription ? (
            <InfinityIcon className="w-5 h-5 lg:w-6 lg:h-6 stroke-[3]" />
          ) : (
            <span className="text-base lg:text-lg font-extrabold tabular-nums">
              {hearts}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
