import { uiText } from "../../lib/uiText.js";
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
  new:         { dot: 'bg-line',    badge: 'border-line bg-paper text-slate',       label: { en: 'New',         ar: 'جديد' } },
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
      className={cx('h-1.5 w-full overflow-hidden rounded-full bg-raised', className)}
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
        <span className="text-lg font-semibold tabular-nums leading-none text-ink">{value}%</span>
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
          <div className="mt-0.5 truncate font-medium text-ink">{lesson.title || lesson.id}</div>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-slate">
            <span className="tabular-nums">
              {lesson.progress_pct || 0}% {isAr ? 'مكتمل' : uiText("complete")}
            </span>
            {(lesson.exercise_block_count || 0) > 0 && (
              <>
                <span aria-hidden="true" className="text-emerald-300">·</span>
                <span className="tabular-nums">
                  {lesson.answered_count}/{lesson.exercise_block_count}{' '}
                  {isAr ? 'تمارين' : uiText("exercises")}
                </span>
              </>
            )}
          </div>
        </div>

        <ChevronRight className="h-5 w-5 shrink-0 text-emerald-600 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
      </div>

      <ProgressBar pct={lesson.progress_pct} className="mt-3 bg-surface" />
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
                : 'text-slate hover:bg-raised hover:text-ink',
            )}
          >
            {isAr ? t.labelAr : t.labelEn}
            <span
              className={cx(
                'rounded-full px-1.5 text-[10px] tabular-nums',
                active ? 'bg-emerald-600 text-white' : 'bg-raised text-slate',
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
          : 'bg-raised text-slate group-hover:bg-surface group-hover:text-ink',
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
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cx(
          'flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-paper sm:px-5',
          focusRing,
        )}
        aria-expanded={open}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-mute" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-ink">{unit.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate">
              <span>
                {unit.lesson_count} {isAr ? 'درس' : unit.lesson_count === 1 ? uiText("lesson") : uiText("lessons")}
              </span>
              {unit.done_count > 0 && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <Check className="h-3 w-3" />
                  {unit.done_count} {isAr ? 'مكتمل' : uiText("done")}
                </span>
              )}
              {unit.in_progress_count > 0 && (
                <span className="text-amber-700">
                  {unit.in_progress_count} {isAr ? 'قيد التقدم' : uiText("in progress")}
                </span>
              )}
            </div>
            <ProgressBar pct={unit.unit_progress} className="mt-2 max-w-xs" />
          </div>
        </div>

        <span className="flex shrink-0 items-center gap-2">
          <span className="hidden text-xs font-medium tabular-nums text-slate sm:inline">
            {Math.round(unit.unit_progress || 0)}%
          </span>
          <ChevronDown
            className={cx(
              'h-4 w-4 text-mute transition-transform duration-200 motion-reduce:transition-none',
              open && 'rotate-180',
            )}
          />
        </span>
      </button>

      {open && (
        <ul className="divide-y divide-line border-t border-line">
          {unit.lessons.map((l) => (
            <li key={l.id}>
              <Link
                to={`/school/lessons/${l.id}`}
                className={cx(
                  'group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-paper sm:gap-4 sm:px-5',
                  focusRing,
                )}
              >
                <LessonMarker status={l.progress_status} number={l.lesson_number} isAr={isAr} />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <div className="truncate text-sm font-medium text-ink">
                      {l.title || l.id}
                    </div>
                    {l.summary && (
                      <span className="shrink-0 rounded border border-line bg-paper px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-slate">
                        {l.summary}
                      </span>
                    )}
                    {l.progress_status === 'in_progress' && (
                      <StatusChip status={l.progress_status} pct={l.progress_pct} isAr={isAr} />
                    )}
                    {l.has_custom_layout && !l.id.startsWith('lesson-g12-math-p1-') ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[11px] font-medium text-violet-800"
                        title={isAr ? 'تصميم مخصص' : uiText("Custom layout")}
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {isAr ? 'مخصص' : uiText("Custom")}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate">
                    {!l.id.startsWith('lesson-g12-math-p1-') && (<span>
                      {l.block_count || 0}{' '}
                      {isAr ? 'كتلة' : l.block_count === 1 ? uiText("block") : uiText("blocks")}
                    </span>)}
                    {(l.exercise_block_count || 0) > 0 && (
                      <>
                        <span aria-hidden="true" className="text-mute">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Target className="h-3 w-3" />
                          {l.answered_count}/{l.exercise_block_count}{' '}
                          {isAr ? 'تمارين' : uiText("exercises")}
                        </span>
                      </>
                    )}
                    {!l.id.startsWith('lesson-g12-math-p1-') && <span aria-hidden="true" className="text-mute">·</span>}
                    <span className="tabular-nums">
                      {l.estimated_minutes || 10} {isAr ? 'دقيقة' : uiText("min")}
                    </span>
                  </div>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5 group-hover:text-slate rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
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
        <div className="h-4 w-24 animate-pulse rounded bg-line motion-reduce:animate-none" />
        <div className="mt-6 h-32 animate-pulse rounded-xl bg-surface motion-reduce:animate-none" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-surface motion-reduce:animate-none" />
          ))}
        </div>
        <p className="sr-only" aria-live="polite">{isAr ? 'جارِ التحميل' : uiText("Loading")}</p>
      </div>
    );
  }

  /* ---------------- error ---------------- */
  if (error) {
    return (
      <div className="mx-auto max-w-md p-6 text-center sm:p-8" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="rounded-xl border border-line bg-surface p-10">
          <p className="font-medium text-ink">{isAr ? 'لم يتم تحميل المادة' : uiText("Couldn’t load this subject")}</p>
          <p className="mt-1 text-sm text-slate">{error}</p>
          <Link
            to="/school"
            className={cx(
              'mt-4 inline-flex items-center rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper',
              focusRing,
            )}
          >
            {isAr ? 'العودة إلى المواد' : uiText("Back to subjects")}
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
          'mb-4 inline-flex items-center gap-1.5 rounded text-sm text-slate transition-colors hover:text-emerald-700',
          focusRing,
        )}
      >
        <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
        {isAr ? 'العودة إلى المواد' : uiText("Back to subjects")}
      </Link>

      {/* Hero — subject name + progress */}
      <div className="mb-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-4 sm:gap-5">
          <BookCover color={subjectColor} className="h-16 w-12 sm:h-20 sm:w-14" />

          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {subjectName || subjectId}
            </h1>
            <p className="mt-1 text-sm text-slate">
              {stats.total} {isAr ? 'درس' : stats.total === 1 ? uiText("lesson") : uiText("lessons")}
              {stats.done > 0 && (
                <>
                  {' · '}
                  <span className="text-emerald-700">
                    {stats.done} {isAr ? 'مكتمل' : uiText("done")}
                  </span>
                </>
              )}
              {stats.inProgress > 0 && (
                <>
                  {' · '}
                  <span className="text-amber-700">
                    {stats.inProgress} {isAr ? 'قيد التقدم' : uiText("in progress")}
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
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'ابحث في الدروس' : uiText("Search lessons")}
              aria-label={isAr ? 'ابحث في الدروس' : uiText("Search lessons")}
              className="h-9 w-full rounded-lg border border-line bg-surface pe-3 ps-9 text-sm text-ink transition-colors placeholder:text-slate hover:border-line focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
          <FilterTabs value={filter} onChange={setFilter} stats={stats} isAr={isAr} />
        </div>
      )}

      {/* Empty */}
      {terms.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface p-12 text-center">
          <p className="font-medium text-ink">
            {isAr ? 'لا يوجد محتوى منشور بعد' : uiText("No content published yet")}
          </p>
          <p className="mt-1 text-sm text-slate">
            {isAr
              ? 'ستظهر الدروس هنا بعد نشرها.'
              : uiText("Lessons for this subject will appear here once published.")}
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface p-12 text-center">
          <p className="font-medium text-ink">
            {isAr ? 'لا توجد دروس مطابقة' : uiText("No lessons match")}
          </p>
          <p className="mt-1 text-sm text-slate">
            {isAr ? 'جرّب تغيير الفلتر أو البحث.' : uiText("Try a different filter or search.")}
          </p>
        </div>
      ) : (
        filtered.map((term, ti) => {
          const termLessons = term.units.reduce((n, u) => n + u.lessons.length, 0);

          return (
            <section key={term.id} className="mb-8">
              <div className="mb-3 flex items-baseline gap-3">
                <h2 className="text-sm font-semibold text-ink">{term.name}</h2>
                <span aria-hidden="true" className="h-px flex-1 bg-line" />
                <span className="text-xs tabular-nums text-slate">
                  {termLessons} {isAr ? 'درس' : termLessons === 1 ? uiText("lesson") : uiText("lessons")}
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