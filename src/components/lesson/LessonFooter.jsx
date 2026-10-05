import { useEffect } from 'react';
import { FeedbackSticker } from './FeedbackSticker';
import { cn } from '../../lib/utils';

import { useLocale } from '../../contexts/LocaleContext';
import { tOr } from '../../lib/tOr';
export function LessonFooter({ onCheck, status, disabled }) {
  const { t } = useLocale();
  // Enter key shortcut
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Enter' && !disabled && status !== 'completed') {
        e.preventDefault();
        onCheck();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onCheck, disabled, status]);

  const isCorrect = status === 'correct';
  const isWrong = status === 'wrong';
  const isCompleted = status === 'completed';

  const buttonLabel = isCorrect
    ? tOr(t, 'lesson.btnContinue', 'Continue')
    : isWrong
    ? tOr(t, 'lesson.btnGotIt', 'Got it')
    : isCompleted
    ? tOr(t, 'lesson.btnFinish', 'Finish')
    : tOr(t, 'lesson.btnCheck', 'Check');

  const buttonColor = isWrong
    ? 'bg-rose-500 hover:bg-rose-600 shadow-[0_4px_0_0_#9f1239]'
    : 'bg-emerald-600 hover:bg-emerald-700 shadow-[0_4px_0_0_#047857]';

  return (
    <footer
      className={cn(
        'fixed bottom-0 left-0 right-0 border-t-2 transition-colors duration-200',
        isCorrect && 'bg-emerald-50 border-emerald-200',
        isWrong && 'bg-rose-50 border-rose-200',
        !isCorrect && !isWrong && 'bg-surface border-line'
      )}
    >
      <div className="mx-auto w-full max-w-[1140px] lg:max-w-7xl px-4 lg:px-8 py-4 lg:py-6">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-6">

          {/* Feedback message */}
          <div className="flex-1 min-h-[32px] flex items-center" role="status" aria-live="polite">
            {isCorrect && (
              <div className="flex items-center gap-2 text-emerald-700">
                <FeedbackSticker state="correct" className="w-14 h-14 shrink-0" />
                <span className="text-base lg:text-lg font-extrabold">{t('auto.nicely_done')}</span>
              </div>
            )}

            {isWrong && (
              <div className="flex items-center gap-2 text-rose-700">
                <FeedbackSticker state="wrong" className="w-14 h-14 shrink-0" />
                <span className="text-base lg:text-lg font-extrabold">{t('auto.not_quite_try_again')}</span>
              </div>
            )}
          </div>

          {/* Action button */}
          <button
            type="button"
            onClick={onCheck}
            disabled={disabled}
            className={cn(
              'shrink-0 w-full sm:w-auto min-w-[180px] h-12 lg:h-14 px-6 lg:px-10',
              'rounded-2xl text-white text-sm lg:text-base font-extrabold uppercase tracking-wide',
              'transition-all duration-100 active:translate-y-[4px] active:shadow-none',
              'disabled:opacity-40 disabled:cursor-not-allowed disabled:active:translate-y-0',
              buttonColor
            )}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </footer>
  );
}
