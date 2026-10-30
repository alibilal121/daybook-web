import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { usePracticeCourse } from '../../lib/usePracticeCourse';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

/**
 * Recent wrong answers, shown side by side with the correct answer.
 * `onLoaded(count)` lets a standalone page show the count in its title;
 * inside the Review hub the panel sets no title of its own.
 */
export function MistakesPanel({ onLoaded }) {
  const { t } = useLocale();
  const nav = useNavigate();
  const { courseId, courseLoading } = usePracticeCourse();
  const [loadedCourse, setLoadedCourse] = useState(null);
  const [rawItems, setItems] = useState([]);
  const [rawLoading, setLoading] = useState(true);
  const items = loadedCourse === courseId && !courseLoading ? rawItems : [];
  const loading = rawLoading || courseLoading || loadedCourse !== courseId;
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setItems([]);setLoadedCourse(courseId);onLoaded?.(0);
    if(courseLoading)return()=>{active=false};
    if(!courseId){setLoading(false);return()=>{active=false};}
    api.get('/learning/practice/mistakes', { params: { course_id: courseId }, headers: { 'x-learning-course': courseId } })
      .then((r) => {
        if (!active) return;
        const list = Array.isArray(r.data) ? r.data.filter(item => String(item.course_id) === String(courseId)) : [];
        setItems(list);
        onLoaded?.(list.length);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, courseId, courseLoading]);

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6 lg:px-10">
      {/* Summary: states what this list is for, in one line */}
      {!loading && items.length > 0 && (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-ink">
              {items.length} {items.length === 1 ? tr('review.mistakeOne', 'answer to revisit') : tr('review.mistakeMany', 'answers to revisit')}
            </h2>
            <p className="mt-1 max-w-prose font-bold text-slate">
              {tr('auto.mistakes_banner_desc', 'Compare what you answered with the correct answer, then try the lesson again.')}
            </p>
          </div>
        </header>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3" role="status" aria-label={tr('auto.loading', 'Loading')}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="mx-auto max-w-md rounded-3xl border border-line bg-surface px-6 py-12 text-center">
          <AlertCircle size={32} className="mx-auto mb-4 text-rose-500" aria-hidden="true" />
          <p className="mb-5 font-bold text-ink">{tr('review.loadFailed', 'Could not load mistakes. Please try again.')}</p>
          <button type="button" onClick={() => setRefreshKey((key) => key + 1)} className="rounded-xl bg-emerald-600 px-5 py-2.5 font-bold text-white">
            {tr('auto.retry', 'Retry')}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface px-6 py-16 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-pine">
            <CheckCircle2 size={32} aria-hidden="true" />
          </div>
          <h2 className="mb-1 text-xl font-extrabold text-ink">
            {tr('auto.all_clear', 'No mistakes to review')}
          </h2>
          <p className="mb-6 font-bold text-slate">
            {tr('auto.no_mistakes_to_review_right_now', 'Wrong answers from your practice show up here.')}
          </p>
          <button
            onClick={() => nav('/practice')}
            className="h-11 rounded-xl bg-emerald-600 px-6 text-sm font-extrabold text-white shadow-[0_3px_0_0_#047857] transition hover:bg-emerald-700 active:translate-y-[2px] active:shadow-[0_1px_0_0_#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            {tr('auto.back_to_practice', 'Start practising')}
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
          {items.map((m, i) => (
            <MistakeCard key={m.id || i} mistake={m} />
          ))}
        </div>
      )}
    </div>
  );
}

function MistakeCard({ mistake }) {
  const { t } = useLocale();
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };
  const repeated = mistake.wrong_count > 1;

  return (
    <article className="flex flex-col rounded-2xl border border-line bg-surface p-5">
      {/* Meta: exercise type and how often it was missed */}
      {(mistake.exercise_type || repeated) && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
          {mistake.exercise_type && (
            <span className="rounded-full bg-raised px-2.5 py-1 capitalize text-slate">
              {String(mistake.exercise_type).toLowerCase().replace(/_/g, ' ')}
            </span>
          )}
          {repeated && (
            <span className="rounded-full bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 text-ink">
              {tr('review.missedTimes', 'Missed')} {mistake.wrong_count}×
            </span>
          )}
        </div>
      )}

      {/* Question */}
      <h3 className="mb-4 text-lg font-extrabold leading-snug tracking-tight text-ink" dir="auto">
        {mistake.question || t('practice.questionNotAvailable')}
      </h3>

      {/* Answers: a coloured rule on the left carries the right/wrong meaning */}
      <dl className="mt-auto space-y-3">
        <div className="border-s-4 border-rose-300 ps-3">
          <dt className="text-xs font-bold text-ink">{tr('auto.your_answer', 'You answered')}</dt>
          <dd className="mt-0.5 break-words font-bold text-slate line-through decoration-rose-400/70" dir="auto">
            {mistake.user_answer || '—'}
          </dd>
        </div>
        <div className="border-s-4 border-emerald-500 ps-3">
          <dt className="text-xs font-bold text-pine">{tr('auto.correct_answer', 'Correct answer')}</dt>
          <dd className="mt-0.5 break-words text-lg font-extrabold text-ink" dir="auto">
            {mistake.correct_answer || '—'}
          </dd>
        </div>
      </dl>
    </article>
  );
}

/** Standalone page (/practice/mistakes). */
export default function Mistakes() {
  const { t } = useLocale();
  const [count, setCount] = useState(0);

  useSetPageTitle({
    title: t('auto.mistakes') || 'Mistakes',
    subtitle: `${count} to review`,
    backTo: '/practice',
  });

  return (
    <div className="h-full overflow-y-auto bg-paper">
      <MistakesPanel onLoaded={setCount} />
    </div>
  );
}
