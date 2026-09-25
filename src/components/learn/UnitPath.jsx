import { useEffect, useState } from 'react';
import api from '../../api/client';
import { UnitBanner } from './UnitBanner';
import { LessonButton } from './LessonButton';

import { useLocale } from '../../contexts/LocaleContext';
import { LessonNodeSkeleton } from '../ui/Shimmer';
export function UnitPath({ unit, order }) {
  const { t } = useLocale();
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/learning/units/${unit.id}/lessons`)
      .then(r => setLessons(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [unit.id]);

  const completedCount = lessons.filter(l => l.completed).length;
  const totalCount = lessons.length;

  // Find first non-completed lesson = "current"
  const currentIdx = lessons.findIndex(l => !l.completed && l.unlocked !== false);

  return (
    <div className="mb-8">
      <UnitBanner
        title={`Unit ${order} — ${unit.title}`}
        description={
          unit.description
            ? unit.description
            : `${completedCount} of ${totalCount} lessons complete`
        }
      />

      {loading ? (
        <UnitPathSkeleton lessonCount={6} />
      ) : lessons.length === 0 ? (
        <div className="text-center py-8 text-slate font-bold text-sm">{t('auto.no_lessons_yet')}</div>
      ) : (
        <div className="relative mt-6 flex flex-col items-center">
          {lessons.map((lesson, i) => (
            <LessonButton
              key={lesson.id}
              id={lesson.id}
              index={i}
              totalCount={totalCount - 1}
              locked={lesson.unlocked === false}
              current={i === currentIdx}
              percentage={i === currentIdx ? (i / totalCount) * 100 : 100}
            />
          ))}
        </div>
      )}
    </div>
  );
}
