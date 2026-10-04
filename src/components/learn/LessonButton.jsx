import { uiText } from "../../lib/uiText.js";
import { Check, Crown, Star, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CircularProgressbarWithChildren } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

import { useLocale } from '../../contexts/LocaleContext';
export function LessonButton({
  id,
  index,
  totalCount,
  locked = false,
  current = false,
  percentage = 0,
  title,
}) {
  const { t } = useLocale();
  const cycleLength = 8;
  const cycleIndex = index % cycleLength;

  let indentationLevel;
  if (cycleIndex <= 2) indentationLevel = cycleIndex;
  else if (cycleIndex <= 4) indentationLevel = 4 - cycleIndex;
  else if (cycleIndex <= 6) indentationLevel = 4 - cycleIndex;
  else indentationLevel = cycleIndex - 8;

  const rightPosition = indentationLevel * 40;

  const isFirst = index === 0;
  const isLast = index === totalCount;
  const isCompleted = !current && !locked;

  // ── FIXED: always route to /lesson/{id} when unlocked ──
  const href = locked ? '#' : `/lesson/${id}`;

  // Icon priority: Lock > Check > Crown > Star
  const Icon = locked ? Lock : isCompleted ? Check : isLast ? Crown : Star;

  return (
    <div
      className="relative flex flex-col items-center"
      style={{
        transform: `translateX(${-rightPosition}px)`,
        marginTop: isFirst && !isCompleted ? 40 : 12,
      }}
    >
      <Link
        to={href}
        aria-disabled={locked}
        style={{ pointerEvents: locked ? 'none' : 'auto' }}
        title={locked ? uiText("Complete the previous lesson to unlock") : title}
      >
        {current ? (
          <div className="relative h-[102px] w-[102px]">
            {/* "START" tooltip */}
            <div className="absolute -top-6 left-2.5 z-10 animate-bounce rounded-xl border-2 border-line bg-surface px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-green-500">{t('auto.start')}<div
                className="absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 transform border-x-8 border-t-8 border-x-transparent border-t-white"
                aria-hidden
              />
            </div>

            {/* Circular progress ring */}
            <CircularProgressbarWithChildren
              value={Number.isNaN(percentage) ? 0 : percentage}
              styles={{
                path: { stroke: '#4ade80' },
                trail: { stroke: '#e5e7eb' },
              }}
            >
              <Button
                size="rounded"
                variant="secondary"
                className="h-[70px] w-[70px] border-b-8"
              >
                <Star className="h-10 w-10 fill-green-500 text-green-500" />
              </Button>
            </CircularProgressbarWithChildren>
          </div>
        ) : (
          <Button
            size="rounded"
            variant={locked ? 'locked' : 'secondary'}
            className="h-[70px] w-[70px] border-b-8"
          >
            <Icon
              className={cn(
                'h-10 w-10',
                locked
                  ? 'fill-neutral-300 stroke-neutral-400 text-mute'
                  : isCompleted
                  ? 'fill-none stroke-[4] text-green-500'
                  : 'fill-yellow-500 text-yellow-500'
              )}
            />
          </Button>
        )}
      </Link>

      {/* Lesson title */}
      {title && (
        <div className="mt-2 text-center text-[11px] font-bold text-slate max-w-[120px] truncate">
          {title}
        </div>
      )}
    </div>
  );
}
