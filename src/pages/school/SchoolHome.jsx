import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap, Star, BookOpen, FileText, BarChart3, Calendar, ChevronRight,
  LoaderCircle, RotateCw, TriangleAlert, Plus,
} from 'lucide-react';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';

const cx = (...classes) => classes.filter(Boolean).join(' ');

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600';

/**
 * First letter for the cover. Arabic subject names nearly all begin with the
 * definite article "ال", so that prefix is skipped or every cover reads alike.
 */
function initialOf(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return '?';
  const body = /^ال.{2,}/.test(trimmed) ? trimmed.slice(2) : trimmed;
  return (body[0] || trimmed[0]).toUpperCase();
}

/** The subject rendered as a book cover, tinted with its own colour. */
function BookCover({ color, initial, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg font-semibold text-white shadow-sm',
        className,
      )}
      style={{ background: color || '#10b981' }}
    >
      <span className="absolute inset-y-0 start-0 w-1.5 bg-black/25" />
      <span className="absolute inset-y-0 start-1.5 w-px bg-white/30" />
      <span className="absolute inset-y-1.5 end-0 w-1 bg-white/85" />
      <span className="absolute inset-y-1.5 end-1 w-px bg-black/10" />
      <span className="relative ps-1.5">{initial}</span>
    </div>
  );
}

function SectionHeading({ title, count }) {
  return (
    <div className="mb-3 flex items-baseline gap-3">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
      {count != null && (
        <span className="text-xs tabular-nums text-slate">{count}</span>
      )}
    </div>
  );
}

function PurchasedBooksSection({ books = [], isAr }) {
  const added = Array.isArray(books) ? books : [];
  return (
    <section className="mt-8 min-w-0 border-t border-line pt-5" aria-labelledby="school-library-heading" data-school-library-section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-slate" />
          <h2 id="school-library-heading" className="text-sm font-semibold text-ink">
            {isAr ? 'كتب من مكتبتي' : 'Books from my library'}
          </h2>
          {added.length > 0 && <span className="rounded-full bg-raised px-2 py-0.5 text-xs tabular-nums text-slate">{added.length}</span>}
          <span className="text-xs text-mute">{isAr ? 'اختياري' : 'Optional'}</span>
        </div>
        <Link to="/library" className={cx('inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-emerald-700 transition-colors hover:bg-raised dark:text-emerald-400', focusRing)}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          {isAr ? 'إضافة من مكتبتي' : 'Add from my library'}
        </Link>
      </div>
      {added.length > 0 && <div className="space-y-2">
        {added.map(b => (
          <Link key={b.id} to={'/library/' + b.id}
            className={cx('group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface p-3 text-ink transition-colors hover:border-emerald-500 hover:bg-raised sm:px-4', focusRing)}>
            <BookCover color="#0ea5e9" initial={initialOf(b.title_ar || b.title_en)} className="h-12 w-9 text-base" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{b.title_ar || b.title_en}</div>
              {b.title_en && b.title_ar && <div className="mt-0.5 truncate text-xs text-slate"><bdi dir="auto">{b.title_en}</bdi></div>}
              <div className="mt-1 truncate text-xs text-mute">
                {b.unit_count || 0} {isAr ? 'وحدة' : uiText('units')} · {b.lesson_count || 0} {isAr ? 'درس' : uiText('lessons')}
              </div>
            </div>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-mute group-hover:text-emerald-600 rtl:-scale-x-100" />
          </Link>
        ))}
      </div>}
    </section>
  );
}

export default function SchoolHome() {
  const { locale } = useLocale();
  const [curriculum, setCurriculum] = useState(null);
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [mastery, setMastery] = useState([]);
  const [reviewDue, setReviewDue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enrolling, setEnrolling] = useState(null);
  const [enrollError, setEnrollError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const isRtl = locale === 'ar' || locale === 'ku';
  const isAr = isRtl;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const cur = await schoolApi.myCurriculum();
        if (cancelled) return;
        setCurriculum(cur);
        if (cur?.grade_id) {
          const [subs, mast, cnt] = await Promise.all([
            schoolApi.listSubjects(cur.grade_id, locale),
            schoolApi.myMastery(locale),
            schoolApi.reviewCount(),
          ]);
          if (cancelled) return;
          setSubjects(subs);
          setMastery(mast);
          setReviewDue(cnt.due || 0);
        } else {
          const list = await schoolApi.listGrades(locale);
          if (cancelled) return;
          setGrades(list);
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setError(e.response?.data?.error || (isAr ? 'تعذّر تحميل المنهج.' : 'Couldn’t load your curriculum.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [locale, reloadToken]);

  /* ---------------- loading ---------------- */
  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6 sm:p-8" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="h-7 w-56 animate-pulse rounded bg-line motion-reduce:animate-none" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-raised motion-reduce:animate-none" />
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-surface motion-reduce:animate-none" />
          ))}
        </div>
        <p className="sr-only" aria-live="polite">{isAr ? 'جارِ التحميل' : uiText("Loading")}</p>
      </div>
    );
  }

  /* ---------------- load failed ---------------- */
  if (error) {
    return (
      <div className="mx-auto max-w-md p-6 sm:p-8" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="rounded-xl border border-line bg-surface p-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <TriangleAlert aria-hidden="true" className="h-5 w-5" />
          </span>
          <p className="mt-4 font-medium text-ink">
            {isAr ? 'تعذّر تحميل المنهج' : uiText("Couldn’t load your curriculum")}
          </p>
          <p className="mt-1 text-sm text-slate">{error}</p>
          <button
            type="button"
            onClick={() => setReloadToken(n => n + 1)}
            className={cx(
              'mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper',
              focusRing,
            )}
          >
            <RotateCw aria-hidden="true" className="h-4 w-4" />
            {isAr ? 'أعد المحاولة' : uiText("Try again")}
          </button>
        </div>
      </div>
    );
  }

  // ── Not enrolled: grade picker ──
  if (!curriculum?.grade_id) {
    return (
      <div className="mx-auto max-w-6xl p-6 sm:p-8" dir={isRtl ? 'rtl' : 'ltr'}>
        <div className="mb-6 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <GraduationCap aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              {isAr ? 'المنهج الدراسي' : uiText("School curriculum")}
            </h1>
            <p className="mt-1 text-sm text-slate">
              {isAr
                ? 'اختر صفك لتبدأ الدراسة للامتحانات الوزارية.'
                : uiText("Pick your grade to start studying for the ministerial exams.")}
            </p>
          </div>
        </div>

        {enrollError && (
          <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            {enrollError}
          </p>
        )}

        {grades.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-surface p-12 text-center">
            <p className="font-medium text-ink">
              {isAr ? 'لا توجد صفوف متاحة' : uiText("No grades available yet")}
            </p>
            <p className="mt-1 text-sm text-slate">
              {isAr ? 'تفقّد الصفحة لاحقاً.' : uiText("Please check back soon.")}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grades.map(g => {
              const busy = enrolling === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={enrolling !== null}
                  onClick={async () => {
                    setEnrolling(g.id);
                    setEnrollError(null);
                    try {
                      await schoolApi.enroll(g.id);
                      window.location.reload();
                    } catch (e) {
                      console.error(e);
                      setEnrolling(null);
                      setEnrollError(
                        isAr
                          ? 'تعذّر التسجيل في هذا الصف. حاول مرة أخرى.'
                          : 'Couldn’t join that grade. Please try again.',
                      );
                    }
                  }}
                  className={cx(
                    'group flex items-center gap-3 rounded-xl border border-line bg-surface p-5 text-start transition-colors',
                    focusRing,
                    enrolling === null
                      ? 'cursor-pointer hover:border-emerald-500 hover:bg-emerald-50/40'
                      : 'cursor-not-allowed',
                    enrolling !== null && !busy && 'opacity-50',
                  )}
                >
                  <span
                    className={cx(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                      g.is_exam_year ? 'bg-amber-50 text-amber-600' : 'bg-raised text-slate',
                    )}
                  >
                    {busy ? (
                      <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin motion-reduce:animate-none" />
                    ) : g.is_exam_year ? (
                      <Star aria-hidden="true" className="h-5 w-5" />
                    ) : (
                      <BookOpen aria-hidden="true" className="h-5 w-5" />
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{g.name}</span>
                    {g.is_exam_year && (
                      <span className="mt-1 inline-block rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                        {isAr ? 'سنة امتحانية' : uiText("Exam year")}
                      </span>
                    )}
                    {busy && (
                      <span className="mt-1 block text-xs text-slate">
                        {isAr ? 'جارٍ التسجيل…' : uiText("Joining…")}
                      </span>
                    )}
                  </span>

                  <ChevronRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5 group-hover:text-slate rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── Enrolled: subjects + mastery ──
  const masteredCount = mastery.filter(m => m.state === 'mastered').length;
  const gradeLabel = curriculum.grade_id.replace('grade-', 'Grade ');
  const masteryPct = mastery.length === 0 ? 0 : Math.round((masteredCount / mastery.length) * 100);

  return (
    <div className="mx-auto max-w-6xl p-6 sm:p-8" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            {isAr ? 'المنهج الدراسي' : uiText("School curriculum")}
          </h1>
          <p className="mt-1 text-sm text-slate">
            <span dir="auto">{gradeLabel}</span>
            {mastery.length > 0 && (
              <>
                {' · '}
                <span className="tabular-nums">
                  {masteredCount}/{mastery.length}
                </span>{' '}
                {isAr ? 'مهارة متقنة' : uiText("skills mastered")}
              </>
            )}
          </p>
          {mastery.length > 0 && (
            <div
              role="progressbar"
              aria-valuenow={masteryPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={isAr ? 'تقدم الإتقان' : uiText("Mastery progress")}
              className="mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/school/mock-exams"
            className={cx(
              'inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700',
              focusRing,
            )}
          >
            <FileText aria-hidden="true" className="h-4 w-4" />
            {isAr ? 'امتحانات تجريبية' : uiText("Mock exams")}
          </Link>
          <Link
            to="/school/mastery"
            className={cx(
              'inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-paper',
              focusRing,
            )}
          >
            <BarChart3 aria-hidden="true" className="h-4 w-4" />
            {isAr ? 'إتقاني' : uiText("My mastery")}
          </Link>
        </div>
      </div>

      {reviewDue > 0 && (
        <Link
          to="/school/review"
          className={cx(
            'group mb-6 flex items-center justify-between gap-4 rounded-xl border border-violet-200 bg-violet-50 p-4 transition-colors hover:border-violet-400 hover:bg-violet-100/60',
            focusRing,
          )}
        >
          <div className="flex items-start gap-3">
            <Calendar aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
            <div>
              <div className="text-sm font-medium text-violet-900">
                {isAr
                  ? `${reviewDue} مهارة بحاجة إلى مراجعة`
                  : `${reviewDue} skill${reviewDue === 1 ? '' : uiText("s")} due for review`}
              </div>
              <div className="mt-0.5 text-xs text-violet-700">
                {isAr
                  ? 'حافظ على مهاراتك — ثلاث دقائق يومياً تكفي.'
                  : uiText("Keep your mastered skills sharp — 3 minutes a day is enough.")}
              </div>
            </div>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-violet-500 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          />
        </Link>
      )}

      <SectionHeading
        title={isAr ? 'المواد' : uiText("Subjects")}
        count={subjects.length > 0 ? subjects.length : null}
      />

      {subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface p-12 text-center">
          <p className="font-medium text-ink">
            {isAr ? 'لا يوجد محتوى منشور بعد' : uiText("No published content yet")}
          </p>
          <p className="mt-1 text-sm text-slate">
            {isAr
              ? 'جارٍ تجهيز محتوى صفك، تفقّد الصفحة لاحقاً.'
              : uiText("Check back soon — your grade’s content is being prepared.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map(s => (
            <Link
              key={s.id}
              to={`/school/subjects/${curriculum.grade_id}/${s.id}`}
              className={cx(
                'group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-emerald-500 hover:bg-emerald-50/30',
                focusRing,
              )}
            >
              <BookCover
                color={s.color}
                initial={initialOf(s.name)}
                className="h-14 w-11 text-base"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-ink">{s.name}</div>
                <div className="mt-0.5 text-xs text-slate">
                  {s.lesson_count || 0}{' '}
                  {isAr ? 'درس' : `lesson${s.lesson_count === 1 ? '' : uiText("s")}`}
                </div>
              </div>
              <ChevronRight
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
              />
            </Link>
          ))}
        </div>
      )}
      <PurchasedBooksSection books={curriculum.library_imports_version===1?curriculum.purchased_books:[]} isAr={isAr} />
    </div>
  );
}