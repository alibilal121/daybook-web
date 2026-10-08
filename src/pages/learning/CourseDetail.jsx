import { TopicIllustration } from '../../components/lesson/TopicIllustration';
import ProBanner from '../../components/pro/ProBanner';
import { unitScene } from '../../lib/courseVisuals';
import { useEffect, useState } from 'react';
import { useRewards } from '../../hooks/useRewards';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Star, Check, Lock, Crown, Play, Globe, RotateCcw } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

import { UnitPathSkeleton } from '../../components/ui/Shimmer';
export default function CourseDetail() {
  const rewards = useRewards();
  const { t, lang } = useLocale();
  const { courseId } = useParams();
  const { setLearningCourseId } = useLocale();
  const nav = useNavigate();
  const [course, setCourse] = useState(null);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  // Keyed by unit id -- undefined while that unit's lessons haven't loaded
  // yet, [] once loaded with no lessons. Lifted up here (rather than each
  // UnitSection fetching its own) so a unit's lock state can depend on
  // whether the *previous* unit is fully complete -- Duolingo-style
  // progression gating, not just lesson-by-lesson within one unit.
  const [lessonsByUnit, setLessonsByUnit] = useState({});
  const [reviewDue, setReviewDue] = useState(0);

  // Show course name + flag in shared AppBar with a back link to /learn
  useSetPageTitle(course ? {
    title: course.name,
    subtitle: course.name_target && course.name_target !== course.name ? course.name_target : null,
    backTo: '/learn?browse=1',
    icon: course.icon || '📘',
    titleTrailing: (
      <Link
        to="/learn?browse=1"
        title={t('learn.allCourses') || 'All courses'}
        aria-label={t('learn.allCourses') || 'All courses'}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate transition-colors hover:bg-raised hover:text-ink"
      >
        <Globe size={18} strokeWidth={2} />
      </Link>
    ),
  } : null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLessonsByUnit({});
    Promise.all([
      api.get(`/learning/courses/${courseId}`, { params: { lang } }),
      api.get(`/learning/courses/${courseId}/units`, { params: { lang } }),
    ]).then(([c, u]) => {
      if (!active) return;
      setCourse(c.data);
      const unitList = u.data || [];
      setUnits(unitList);
      // Cache the course ID so /learn redirects here instantly next time
      if (c.data?.id) setLearningCourseId(c.data.id);
      for (const unit of unitList) {
        api.get(`/learning/units/${unit.id}/lessons`, { params: { lang } })
          .then(r => { if (active) setLessonsByUnit(prev => ({ ...prev, [unit.id]: r.data || [] })); })
          .catch(() => { if (active) setLessonsByUnit(prev => ({ ...prev, [unit.id]: [] })); });
      }
    }).catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [courseId, lang]);

  // Spaced-repetition words due in this course (0 when not signed in / none yet).
  useEffect(() => {
    api.get('/learning/review/count', { params: { courseId } })
      .then((r) => setReviewDue(Number(r.data?.due) || 0))
      .catch(() => setReviewDue(0));
  }, [courseId]);

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <header className="h-16 border-b border-zinc-200 bg-white shrink-0" />
        <div className="flex-1 p-4 max-w-2xl mx-auto w-full"><UnitPathSkeleton lessonCount={6} /></div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-500 mb-4">{t('auto.course_not_found')}</p>
          <button
            onClick={() => nav('/learn')}
            className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium"
          >{t('auto.back_to_learn')}</button>
        </div>
      </div>
    );
  }

  const isUnitComplete = (unit) => {
    const ls = lessonsByUnit[unit?.id];
    return !!ls && ls.length > 0 && ls.every(l => l.completed);
  };

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      {/* Winding path */}
      <main className="flex-1 overflow-y-auto">
        <div className="py-8 pb-32">
          <ProBanner />
          {reviewDue > 0 && (
            <div className="max-w-md mx-auto px-6 mb-6">
              <Link
                to={`/review?courseId=${encodeURIComponent(courseId)}`}
                className="flex items-center justify-between rounded-2xl border-2 border-sky-200 bg-sky-50 px-4 py-3 font-extrabold text-sky-700 hover:bg-sky-100"
              >
                <span className="inline-flex items-center gap-2"><RotateCcw size={18} /> {t('review.words') !== 'review.words' ? t('review.words') : 'Word review'}</span>
                <span className="rounded-full bg-sky-600 px-2.5 py-0.5 text-sm text-white">{reviewDue}</span>
              </Link>
            </div>
          )}
          {units.length === 0 ? (
            <div className="max-w-md mx-auto px-6 py-16 text-center">
              <div className="text-4xl mb-3">📚</div>
              <p className="text-sm text-zinc-500">{t('auto.no_units_yet')}</p>
            </div>
          ) : (
            units.map((u, idx) => (
              <UnitSection
                key={u.id}
                unit={u}
                order={idx + 1}
                lessons={lessonsByUnit[u.id]}
                locked={idx > 0 && !isUnitComplete(units[idx - 1])}
              />
            ))
          )}
        </div>
      </main>
    </div>
  );
}

function UnitSection({ unit, order, lessons, locked }) {
  const { t } = useLocale();
  const loading = lessons === undefined;
  const list = lessons || [];

  const completedCount = list.filter(l => l.completed).length;
  const total = list.length;
  // "Current" = first lesson that isn't completed -- but never while the
  // unit itself is locked, or its first lesson would show as reachable
  // before the prior unit is even done.
  const currentIdx = locked ? -1 : list.findIndex(l => !l.completed);

  return (
    <div className="mb-10">
      {/* Unit banner */}
      <div className="max-w-md mx-auto px-6">
        <div className={`rounded-2xl p-5 shadow-sm ${locked ? 'bg-zinc-300 text-zinc-600' : 'bg-emerald-600 text-white'}`}>
          <div className="flex items-center justify-between gap-3 mb-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
              {locked && <Lock size={12} strokeWidth={2.5} />}
              <span>{t('course.unitLabel')}</span> <bdi>{order}</bdi>
            </div>
            {total > 0 && (
              <div dir="ltr" className="text-[11px] font-semibold opacity-80 tabular-nums">
                {completedCount} / {total}
              </div>
            )}
          </div>
          <TopicIllustration scene={unitScene(unit.id)} className="w-full mb-4 rounded-xl" />
          <div dir="auto" className="text-lg font-bold tracking-tight leading-tight">
            {unit.title}
          </div>
          {unit.title_target && unit.title_target !== unit.title && (
            <div dir="auto" className="mt-1 text-xs opacity-80">{unit.title_target}</div>
          )}
          {unit.description && (
            <p dir="auto" className="text-[13px] opacity-90 mt-1.5 leading-relaxed">
              {unit.description}
            </p>
          )}
          {total > 0 && (
            <div className={`h-1.5 rounded-full mt-3 overflow-hidden ${locked ? 'bg-zinc-400/40' : 'bg-white/20'}`}>
              <div
                className={`h-full transition-all duration-500 rounded-full ${locked ? 'bg-zinc-500' : 'bg-white'}`}
                style={{ width: `${(completedCount / total) * 100}%` }}
              />
            </div>
          )}
        </div>
      </div>


      {/* Winding lesson nodes */}
      <div className="mt-8 flex flex-col items-center">
        {loading ? (
          <div className="space-y-3 py-4">
            <UnitPathSkeleton lessonCount={6} />
          </div>
        ) : list.length === 0 ? (
          <div className="text-zinc-400 text-sm py-8">{t('auto.no_lessons_yet')}</div>
        ) : (
          list.map((lesson, i) => (
            <LessonNode
              key={lesson.id}
              lesson={lesson}
              index={i}
              total={total}
              isCurrent={i === currentIdx}
              isLast={i === total - 1}
            />
          ))
        )}
      </div>
    </div>
  );
}

function LessonNode({ lesson, index, total, isCurrent, isLast }) {
  const { t } = useLocale();
  const rewards = useRewards();
  const nav = useNavigate();

  // Winding offset: 0, 40, 0, -40 pattern
  const offsets = [0, 40, 0, -40];
  const offset = offsets[index % 4];

  const completed = !!lesson.completed;
  const locked = !completed && !isCurrent;

  const Icon = completed ? Check : isLast ? Crown : Star;

  // Color classes
  const btnClass = completed
    ? 'bg-emerald-500 border-b-[5px] border-emerald-700 text-white hover:bg-emerald-600'
    : isCurrent
    ? 'bg-emerald-600 border-b-[5px] border-emerald-800 text-white hover:bg-emerald-700'
    : 'bg-zinc-200 border-b-[5px] border-zinc-300 text-zinc-400 cursor-not-allowed';

  const handleClick = () => {
    if (locked) return;
    nav(`/lesson/${lesson.id}`);
  };

  return (
    <div
      className="relative flex flex-col items-center mb-4"
      style={{ transform: `translateX(${offset}px)` }}
    >
      {/* "START" bubble for current */}
      {isCurrent && (
        <div className="absolute -top-10 z-10 animate-bounce">
          <div className="relative bg-white border-2 border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-xl shadow-sm">{t('auto.start')}<div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-white border-r-2 border-b-2 border-emerald-200" />
          </div>
        </div>
      )}

      <button
        onClick={handleClick}
        disabled={locked}
        aria-label={lesson.title}
        className={`w-[72px] h-[72px] rounded-full flex items-center justify-center text-2xl transition-all active:translate-y-1 active:border-b-0 ${btnClass}`}
      >
        <Icon
          size={30}
          strokeWidth={completed ? 3 : 2.2}
          className={completed ? '' : isCurrent ? 'fill-white' : ''}
        />
      </button>

      {/* Lesson title below */}
      <div
        dir="auto"
        className={`mt-2 text-center text-[11px] font-medium max-w-[130px] truncate ${
          locked ? 'text-zinc-400' : 'text-zinc-600'
        }`}
      >
        {lesson.title}
      </div>

      {lesson.title_target && lesson.title_target !== lesson.title && (
        <div dir="auto" className="mt-0.5 max-w-[150px] text-center text-[10px] text-zinc-500">{lesson.title_target}</div>
      )}

      {/* XP hint for current */}
      {isCurrent && lesson.xp_reward > 0 && (
        <div className="text-[10px] font-semibold text-emerald-600 mt-0.5">
          <bdi dir="ltr">+{rewards.get('lesson_complete', lesson.xp_reward)}</bdi>{' '}<bdi>{t('game.xp')}</bdi>
        </div>
      )}
    </div>
  );
}
