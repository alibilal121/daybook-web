// SubjectHome.jsx — grade + subject landing page.
// Shows terms → units → lessons with per-user progress, search, filter,
// and "continue where you left off". Custom-layout lessons get a badge.

import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  ChevronRight,
  ChevronDown,
  BookOpen,
  Sparkles,
  Target,
  Search,
  Check,
} from 'lucide-react';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

const cx = (...classes) => classes.filter(Boolean).join(' ');

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600';

/* ------------------------------------------------------------------ */
/* Status meta                                                        */
/* ------------------------------------------------------------------ */
const STATUS_META = {
  new:         { dot: 'bg-zinc-300',    badge: 'border-zinc-200 bg-zinc-50 text-zinc-600',       label: { en: 'New',         ar: 'جديد' } },
  in_progress: { dot: 'bg-amber-500',   badge: 'border-amber-200 bg-amber-50 text-amber-900',   label: { en: 'In progress', ar: 'قيد التقدم' } },
  done:        { dot: 'bg-emerald-500', badge: 'border-emerald-200 bg-emerald-50 text-emerald-900', label: { en: 'Done',        ar: 'مكتمل' } },
};

const metaFor = (status) => STATUS_META[status] || STATUS_META.new;

/** Status as a chip, and as text for screen readers. */
function StatusChip({ status, pct, isAr }) {
  const meta = metaFor(status);
  const name = isAr ? meta.label.ar : meta.label.en;
  const text = status === 'in_progress' && pct != null ? `${pct}%` : name;

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[11px] font-medium',
        meta.badge,
      )}
    >
      <span aria-hidden="true" className={cx('h-1.5 w-1.5 rounded-full', meta.dot)} />
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{name}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                       */
/* ------------------------------------------------------------------ */
function ProgressBar({ pct, className = '' }) {
  const value = Math.min(100, Math.max(0, pct || 0));
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cx('h-1.5 w-full overflow-hidden rounded-full bg-zinc-100', className)}
    >
      <div
        className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 motion-reduce:transition-none"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

/** Overall progress as a ring, so the headline number reads at a glance. */
function ProgressRing({ pct, label }) {
  const size = 76;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = Math.min(100, Math.max(0, pct || 0));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-zinc-100"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (circumference * value) / 100}
          className="stroke-emerald-500 transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-semibold tabular-nums leading-none text-zinc-900">{value}%</span>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

/** The subject rendered as a book cover, tinted with its own colour. */
function BookCover({ color, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={cx('relative shrink-0 overflow-hidden rounded-lg shadow-sm', className)}
      style={{ background: color }}
    >
      <span className="absolute inset-y-0 start-0 w-1.5 bg-black/25" />
      <span className="absolute inset-y-0 start-1.5 w-px bg-white/30" />
      <span className="absolute inset-y-1.5 end-0 w-1 rounded-s-[1px] bg-white/85" />
      <span className="absolute inset-y-1.5 end-1 w-px bg-black/10" />
    </div>
  );
}

function ContinueCard({ lesson, isAr, subjColor }) {
  if (!lesson) return null;
  const labelEn = 'Continue where you left off';
  const labelAr = 'أكمل من حيث توقفت';

  return (
    <Link
      to={`/school/lessons/${lesson.id}`}
      className={cx(
        'group mb-6 block rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 transition-colors hover:border-emerald-300 hover:bg-emerald-50',
        focusRing,
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white"
          style={{ background: subjColor || '#10B981' }}
        >
          <Play className="h-4 w-4 rtl:-scale-x-100" fill="currentColor" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-emerald-800">{isAr ? labelAr : labelEn}</div>
          <div className="mt-0.5 truncate font-medium text-zinc-900">{lesson.title || lesson.id}</div>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-zinc-600">
            <span className="tabular-nums">
              {lesson.progress_pct || 0}% {isAr ? 'مكتمل' : 'complete'}
            </span>
            {(lesson.exercise_block_count || 0) > 0 && (
              <>
                <span aria-hidden="true" className="text-emerald-300">·</span>
                <span className="tabular-nums">
                  {lesson.answered_count}/{lesson.exercise_block_count}{' '}
                  {isAr ? 'تمارين' : 'exercises'}
                </span>
              </>
            )}
          </div>
        </div>

        <ChevronRight className="h-5 w-5 shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
      </div>

      <ProgressBar pct={lesson.progress_pct} className="mt-3 bg-white" />
    </Link>
  );
}

function FilterTabs({ value, onChange, stats, isAr }) {
  const tabs = [
    { id: 'all',         labelEn: 'All',         labelAr: 'الكل',        count: stats.total },
    { id: 'new',         labelEn: 'New',         labelAr: 'جديد',        count: stats.notStarted },
    { id: 'in_progress', labelEn: 'In progress', labelAr: 'قيد التقدم', count: stats.inProgress },
    { id: 'done',        labelEn: 'Done',        labelAr: 'مكتمل',       count: stats.done },
  ];
  return (
    <div className="flex flex-wrap items-center gap-1">
      {tabs.map((t) => {
        const active = value === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-pressed={active}
            className={cx(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              focusRing,
              active
                ? 'bg-emerald-50 text-emerald-800'
                : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900',
            )}
          >
            {isAr ? t.labelAr : t.labelEn}
            <span
              className={cx(
                'rounded-full px-1.5 text-[10px] tabular-nums',
                active ? 'bg-emerald-600 text-white' : 'bg-zinc-100 text-zinc-500',
              )}
            >
              {t.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Lesson marker: its number in the unit, or a tick once finished. */
function LessonMarker({ status, number, isAr }) {
  if (status === 'done') {
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
        <Check aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">{isAr ? STATUS_META.done.label.ar : STATUS_META.done.label.en}</span>
      </span>
    );
  }
  return (
    <span
      className={cx(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold tabular-nums',
        status === 'in_progress'
          ? 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
          : 'bg-zinc-100 text-zinc-500 group-hover:bg-white group-hover:text-zinc-700',
      )}
    >
      {number}
    </span>
  );
}

function UnitCard({ unit, isAr, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);

  // Searching or filtering re-opens the unit, so matches aren't hidden.
  useEffect(() => {
    setOpen(defaultOpen);
  }, [defaultOpen]);

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cx(
          'flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-zinc-50 sm:px-5',
          focusRing,
        )}
        aria-expanded={open}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-zinc-900">{unit.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
              <span>
                {unit.lesson_count} {isAr ? 'درس' : unit.lesson_count === 1 ? 'lesson' : 'lessons'}
              </span>
              {unit.done_count > 0 && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <Check className="h-3 w-3" />
                  {unit.done_count} {isAr ? 'مكتمل' : 'done'}
                </span>
              )}
              {unit.in_progress_count > 0 && (
                <span className="text-amber-700">
                  {unit.in_progress_count} {isAr ? 'قيد التقدم' : 'in progress'}
                </span>
              )}
            </div>
            <ProgressBar pct={unit.unit_progress} className="mt-2 max-w-xs" />
          </div>
        </div>

        <span className="flex shrink-0 items-center gap-2">
          <span className="hidden text-xs font-medium tabular-nums text-zinc-500 sm:inline">
            {Math.round(unit.unit_progress || 0)}%
          </span>
          <ChevronDown
            className={cx(
              'h-4 w-4 text-zinc-400 transition-transform duration-200 motion-reduce:transition-none',
              open && 'rotate-180',
            )}
          />
        </span>
      </button>

      {open && (
        <ul className="divide-y divide-zinc-100 border-t border-zinc-100">
          {unit.lessons.map((l) => (
            <li key={l.id}>
              <Link
                to={`/school/lessons/${l.id}`}
                className={cx(
                  'group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-zinc-50 sm:gap-4 sm:px-5',
                  focusRing,
                )}
              >
                <LessonMarker status={l.progress_status} number={l.lesson_number} isAr={isAr} />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <div className="truncate text-sm font-medium text-zinc-900">
                      {l.title || l.id}
                    </div>
                    {l.summary && (
                      <span className="shrink-0 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-600">
                        {l.summary}
                      </span>
                    )}
                    {l.progress_status === 'in_progress' && (
                      <StatusChip status={l.progress_status} pct={l.progress_pct} isAr={isAr} />
                    )}
                    {l.has_custom_layout ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[11px] font-medium text-violet-800"
                        title={isAr ? 'تصميم مخصص' : 'Custom layout'}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {isAr ? 'مخصص' : 'Custom'}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
                    <span>
                      {l.block_count || 0}{' '}
                      {isAr ? 'كتلة' : l.block_count === 1 ? 'block' : 'blocks'}
                    </span>
                    {(l.exercise_block_count || 0) > 0 && (
                      <>
                        <span aria-hidden="true" className="text-zinc-300">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Target className="h-3 w-3" />
                          {l.answered_count}/{l.exercise_block_count}{' '}
                          {isAr ? 'تمارين' : 'exercises'}
                        </span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-zinc-300">·</span>
                    <span className="tabular-nums">
                      {l.estimated_minutes || 10} {isAr ? 'دقيقة' : 'min'}
                    </span>
                  </div>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-500 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main                                                               */
/* ------------------------------------------------------------------ */
export default function SubjectHome() {
  const { gradeId, subjectId } = useParams();
  const { locale } = useLocale();
  const [terms, setTerms] = useState([]);
  const [subjectName, setSubjectName] = useState('');
  const [subjectColor, setSubjectColor] = useState('#10B981');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  // Tell AppBar what to show (Arabic name once subject loads; URL fallback until then)
  useSetPageTitle({
    title: subjectName || null,
    backTo: '/school',
  });

  const rtl = locale === 'ar' || locale === 'ku';
  const isAr = rtl;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const tree = await schoolApi.subjectTree(gradeId, subjectId, locale);
        if (cancelled) return;
        setTerms(tree);
        try {
          const subs = await schoolApi.listSubjects(gradeId, locale);
          if (cancelled) return;
          const subj = subs.find((s) => s.id === subjectId);
          if (subj) {
            setSubjectName(subj.name || subjectId);
            if (subj.color) setSubjectColor(subj.color);
          } else {
            setSubjectName(subjectId);
          }
        } catch {
          setSubjectName(subjectId);
        }
      } catch (e) {
        if (!cancelled) setError(e.response?.data?.error || 'Failed to load subject');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [gradeId, subjectId, locale]);

  const allLessons = useMemo(
    () => terms.flatMap((t) => t.units.flatMap((u) => u.lessons)),
    [terms],
  );

  const stats = useMemo(() => {
    const total = allLessons.length;
    const done = allLessons.filter((l) => l.progress_status === 'done').length;
    const inProgress = allLessons.filter((l) => l.progress_status === 'in_progress').length;
    const notStarted = total - done - inProgress;
    const pct = total === 0 ? 0 : Math.round(((done + inProgress * 0.5) / total) * 100);
    return { total, done, inProgress, notStarted, pct };
  }, [allLessons]);

  const continueLesson = useMemo(() => {
    const candidates = allLessons
      .filter((l) => l.progress_status === 'in_progress' && l.last_answered_at)
      .sort((a, b) => new Date(b.last_answered_at) - new Date(a.last_answered_at));
    return candidates[0] || null;
  }, [allLessons]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return terms
      .map((t) => ({
        ...t,
        units: t.units
          .map((u) => ({
            ...u,
            // Number lessons before filtering so the numbering never shifts.
            lessons: u.lessons
              .map((l, i) => ({ ...l, lesson_number: i + 1 }))
              .filter((l) => {
                if (filter === 'new' && l.progress_status !== 'new') return false;
                if (filter === 'in_progress' && l.progress_status !== 'in_progress') return false;
                if (filter === 'done' && l.progress_status !== 'done') return false;
                if (q) {
                  const hay = `${l.title || ''} ${l.code || ''}`.toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              }),
          }))
          .filter((u) => u.lessons.length > 0),
      }))
      .filter((t) => t.units.length > 0);
  }, [terms, filter, query]);

  const narrowing = filter !== 'all' || query.trim() !== '';

  /* ---------------- loading ---------------- */
  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6 sm:p-8" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="h-4 w-24 animate-pulse rounded bg-zinc-200 motion-reduce:animate-none" />
        <div className="mt-6 h-32 animate-pulse rounded-xl bg-white motion-reduce:animate-none" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-white motion-reduce:animate-none" />
          ))}
        </div>
        <p className="sr-only" aria-live="polite">{isAr ? 'جارِ التحميل' : 'Loading'}</p>
      </div>
    );
  }

  /* ---------------- error ---------------- */
  if (error) {
    return (
      <div className="mx-auto max-w-md p-6 text-center sm:p-8" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="rounded-xl border border-zinc-200 bg-white p-10">
          <p className="font-medium text-zinc-900">{isAr ? 'لم يتم تحميل المادة' : 'Couldn’t load this subject'}</p>
          <p className="mt-1 text-sm text-zinc-500">{error}</p>
          <Link
            to="/school"
            className={cx(
              'mt-4 inline-flex items-center rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50',
              focusRing,
            )}
          >
            {isAr ? 'العودة إلى المواد' : 'Back to subjects'}
          </Link>
        </div>
      </div>
    );
  }

  /* ---------------- main ---------------- */
  return (
    <div className="mx-auto max-w-6xl p-6 sm:p-8" dir={rtl ? 'rtl' : 'ltr'}>
      {/* Back */}
      <Link
        to="/school"
        className={cx(
          'mb-4 inline-flex items-center gap-1.5 rounded text-sm text-zinc-500 transition-colors hover:text-emerald-700',
          focusRing,
        )}
      >
        <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
        {isAr ? 'العودة إلى المواد' : 'Back to subjects'}
      </Link>

      {/* Hero — subject name + progress */}
      <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex items-start gap-4 sm:gap-5">
          <BookCover color={subjectColor} className="h-16 w-12 sm:h-20 sm:w-14" />

          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
              {subjectName || subjectId}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {stats.total} {isAr ? 'درس' : stats.total === 1 ? 'lesson' : 'lessons'}
              {stats.done > 0 && (
                <>
                  {' · '}
                  <span className="text-emerald-700">
                    {stats.done} {isAr ? 'مكتمل' : 'done'}
                  </span>
                </>
              )}
              {stats.inProgress > 0 && (
                <>
                  {' · '}
                  <span className="text-amber-700">
                    {stats.inProgress} {isAr ? 'قيد التقدم' : 'in progress'}
                  </span>
                </>
              )}
            </p>

            {/* Bar on phones; the ring takes over from sm up. */}
            <ProgressBar pct={stats.pct} className="mt-4 sm:hidden" />
          </div>

          <div className="hidden shrink-0 items-center sm:flex">
            <ProgressRing
              pct={stats.pct}
              label={`${stats.pct}% ${isAr ? 'إجمالي التقدم' : 'overall progress'}`}
            />
          </div>
        </div>
      </div>

      {/* Continue card */}
      <ContinueCard lesson={continueLesson} isAr={isAr} subjColor={subjectColor} />

      {/* Search + filters */}
      {stats.total > 0 && (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-72">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'ابحث في الدروس' : 'Search lessons'}
              aria-label={isAr ? 'ابحث في الدروس' : 'Search lessons'}
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white pe-3 ps-9 text-sm text-zinc-900 transition-colors placeholder:text-zinc-500 hover:border-zinc-300 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <FilterTabs value={filter} onChange={setFilter} stats={stats} isAr={isAr} />
        </div>
      )}

      {/* Empty */}
      {terms.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center">
          <p className="font-medium text-zinc-900">
            {isAr ? 'لا يوجد محتوى منشور بعد' : 'No content published yet'}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            {isAr
              ? 'ستظهر الدروس هنا بعد نشرها.'
              : 'Lessons for this subject will appear here once published.'}
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center">
          <p className="font-medium text-zinc-900">
            {isAr ? 'لا توجد دروس مطابقة' : 'No lessons match'}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            {isAr ? 'جرّب تغيير الفلتر أو البحث.' : 'Try a different filter or search.'}
          </p>
        </div>
      ) : (
        filtered.map((term, ti) => {
          const termLessons = term.units.reduce((n, u) => n + u.lessons.length, 0);

          return (
            <section key={term.id} className="mb-8">
              <div className="mb-3 flex items-baseline gap-3">
                <h2 className="text-sm font-semibold text-zinc-900">{term.name}</h2>
                <span aria-hidden="true" className="h-px flex-1 bg-zinc-200" />
                <span className="text-xs tabular-nums text-zinc-500">
                  {termLessons} {isAr ? 'درس' : termLessons === 1 ? 'lesson' : 'lessons'}
                </span>
              </div>
              <div className="space-y-3">
                {term.units.map((unit, ui) => (
                  <UnitCard
                    key={unit.id}
                    unit={unit}
                    isAr={isAr}
                    defaultOpen={narrowing || (ti === 0 && ui === 0)}
                  />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}