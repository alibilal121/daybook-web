import { cn } from '../../lib/utils';

/**
 * Base shimmer block — pulses like a loading placeholder.
 * Usage: <Shimmer className="h-4 w-32 rounded" />
 */
export function Shimmer({ className }) {
  return (
    <div className={cn('bg-zinc-200 animate-pulse rounded', className)} />
  );
}

/** Horizontal lines of text */
export function ShimmerText({ lines = 2, className }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Shimmer
          key={i}
          className={cn('h-3', i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full')}
        />
      ))}
    </div>
  );
}

/** Course card skeleton (image + title + desc + progress) */
export function CourseCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-zinc-200 p-5 flex items-center gap-4">
      <Shimmer className="w-14 h-14 rounded-xl shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <Shimmer className="h-4 w-2/3 rounded" />
        <Shimmer className="h-3 w-1/2 rounded" />
        <Shimmer className="h-2 w-full rounded-full mt-3" />
      </div>
    </div>
  );
}

/** List of course cards */
export function CourseListSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <CourseCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Unit banner skeleton */
export function UnitBannerSkeleton() {
  return (
    <div className="bg-white rounded-2xl border-2 border-zinc-200 p-6">
      <div className="flex items-center justify-between mb-3">
        <Shimmer className="h-3 w-20 rounded" />
        <Shimmer className="h-3 w-12 rounded" />
      </div>
      <Shimmer className="h-6 w-2/3 rounded mb-3" />
      <Shimmer className="h-3 w-full rounded mb-1.5" />
      <Shimmer className="h-3 w-4/5 rounded mb-4" />
      <Shimmer className="h-1.5 w-full rounded-full" />
    </div>
  );
}

/** Lesson node circle skeleton (for winding path) */
export function LessonNodeSkeleton({ offset = 0 }) {
  return (
    <div
      className="flex flex-col items-center my-6"
      style={{ transform: `translateX(${offset}px)` }}
    >
      <Shimmer className="w-20 h-20 rounded-full" />
      <Shimmer className="h-3 w-24 rounded mt-3" />
    </div>
  );
}

/** Full winding path with unit banner + 6 lesson nodes */
export function UnitPathSkeleton({ lessonCount = 6 }) {
  const offsets = [0, -60, -30, 30, 60, 20];
  return (
    <div className="space-y-8">
      <UnitBannerSkeleton />
      <div className="flex flex-col items-center">
        {Array.from({ length: lessonCount }).map((_, i) => (
          <LessonNodeSkeleton
            key={i}
            offset={offsets[i % offsets.length]}
          />
        ))}
      </div>
    </div>
  );
}
