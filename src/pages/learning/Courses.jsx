import { useEffect, useState, useMemo } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  GraduationCap, BookOpen, ChevronRight,
  Flag, Trophy, BarChart3, Store, Languages } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

import { CourseListSkeleton } from '../../components/ui/Shimmer';

/* ─── Per-route AppBar actions ─────────────────────────────────── */
function LearnActions() {
  const { t } = useLocale();
  const items = [
    { to: '/gamification/quests',     icon: <Flag size={18} />,      key: 'page.gamificationQuests', alt: 'Quests' },
    { to: '/learn/achievements',       icon: <Trophy size={18} />,    key: 'page.achievements',       alt: 'Achievements' },
    { to: '/gamification/leaderboard', icon: <BarChart3 size={18} />, key: 'page.leaderboard',        alt: 'Leaderboard' },
    { to: '/gamification/shop',        icon: <Store size={18} />,     key: 'page.shop',               alt: 'Store' },
  ];
  const label = (k, fallback) => {
    const v = t(k);
    return v && v !== k ? v : fallback;
  };
  return (
    <div className="flex items-center gap-0.5">
      {items.map((it) => {
        const l = label(it.key, it.alt);
        return (
          <Link
            key={it.to}
            to={it.to}
            title={l}
            aria-label={l}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate transition-colors hover:bg-raised hover:text-ink"
          >
            {it.icon}
          </Link>
        );
      })}
    </div>
  );
}

/* ─── Stat pill ─────────────────────────────────────────────────── */
function StatPill({ icon, label, value, accent, progress }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate">
        <span aria-hidden="true">{icon}</span>
        <span>{label}</span>
      </div>
      <div className={`mt-1 text-xl font-extrabold tabular-nums ${accent}`}>
        {value}
      </div>
      {typeof progress === 'number' && (
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-100">
          <div
            className="h-full rounded-full bg-amber-500 transition-[width] duration-500"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
}

export default function Courses() {
  const { t } = useLocale();
  const { learningLang, learningCourseId, setLearningLang } = useLocale();
  const location = useLocation();
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // If URL has ?browse=1, skip auto-redirect (user explicitly wants to browse)
  const browseMode = location.search.includes('browse=1');

  // ── Fetch courses + gamification summary ──
  useEffect(() => {
    Promise.all([
      api.get('/learning/courses'),
      api.get('/learning/gamification/summary').catch(() => ({ data: null })),
    ])
      .then(([cRes, sRes]) => {
        setCourses(cRes.data || []);
        setSummary(sRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Change-language button — passed to AppBar via page title context
  const changeLangBtn = useMemo(() => {
    if (!learningLang) return null;
    return (
      <button
        onClick={() => setLearningLang(null)}
        aria-label={t('auto.change_language')}
        title={t('auto.change_language')}
        className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 transition px-2"
      >
        {/* Icon only on phones: with the text the toolbar is wider than 360px and the page scrolls sideways. */}
        <Languages size={18} className="sm:hidden" />
        <span className="hidden sm:inline">{t('auto.change_language')}</span>
      </button>
    );
  }, [learningLang, setLearningLang, t]);

  // AppBar right action = change-lang link + 4 icons
  const rightAction = useMemo(
    () => (
      <div className="flex items-center gap-1">
        {changeLangBtn}
        <LearnActions />
      </div>
    ),
    [changeLangBtn],
  );

  useSetPageTitle({
    title: browseMode ? t('learn.allCourses') : t('learn.learn'),
    subtitle: browseMode ? t('learn.availableCount', { n: courses.length }) : (learningLang || null),
    rightAction,
  });

  // ── INSTANT redirect (only if NOT browsing) ──
  if (learningCourseId && !browseMode) {
    return <Navigate to={`/learn/${learningCourseId}`} replace />;
  }

  // Filter by language — BUT only when NOT in browse mode
  const filtered = (learningLang && !browseMode)
    ? courses.filter(c => c.language === learningLang)
    : courses;

  // Auto-redirect if exactly 1 match (only if NOT browsing)
  if (!loading && learningLang && filtered.length === 1 && !browseMode) {
    return <Navigate to={`/learn/${filtered[0].id}`} replace />;
  }

  // Level progress — XP resets every 100
  const level = summary?.level ?? 1;
  const totalXp = summary?.totalXp ?? 0;
  const levelProgress = totalXp % 100;

  const label = (k, fallback) => {
    const v = t(k);
    return v && v !== k ? v : fallback;
  };

  if (loading) {
    return (
      <div className="p-4">
        <CourseListSkeleton count={4} />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24">

          {/* ── Gamification strip — 4 pills ── */}
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatPill
              icon="❤️"
              label={label('profile.hearts', 'Hearts')}
              value={`${summary?.hearts ?? 0}/${summary?.hearts_max ?? summary?.maxHearts ?? 5}`}
              accent="text-rose-500"
            />
            <StatPill
              icon="💎"
              label={label('profile.gems', 'Gems')}
              value={summary?.gems ?? 0}
              accent="text-sky-500"
            />
            <StatPill
              icon="🔥"
              label={label('profile.streak', 'Streak')}
              value={summary?.streak ?? 0}
              accent="text-orange-500"
            />
            <StatPill
              icon="⭐"
              label={label('profile.level', 'Level')}
              value={`Lv ${level}`}
              accent="text-amber-500"
              progress={levelProgress}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-zinc-200 px-6 py-16 text-center max-w-lg mx-auto">
              <GraduationCap size={48} className="text-zinc-200 mx-auto mb-4" />
              <div className="text-base font-semibold text-zinc-900 mb-1">{t('auto.no_courses_available')}</div>
              <div className="text-sm text-zinc-500">
                {learningLang ? t('learn.comingSoon', { lang: learningLang }) : t('learn.checkBackSoon')}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(c => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function CourseCard({ course }) {
  const { t } = useLocale();
  return (
    <Link
      to={`/learn/${course.id}`}
      className="group bg-white rounded-xl border border-zinc-200 p-5 hover:border-zinc-300 hover:shadow-sm transition-all flex flex-col"
    >
      <div className="flex items-start gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-2xl shrink-0">
          {course.icon || '📘'}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-base font-semibold tracking-tight text-zinc-900 truncate">
            {course.name}
          </div>
          <div className="text-xs text-zinc-500 font-medium mt-0.5">
            {course.language} · {course.level}
          </div>
        </div>
      </div>
      {course.description && (
        <p className="text-sm text-zinc-500 line-clamp-2 mb-4 flex-1">
          {course.description}
        </p>
      )}
      <div className="flex items-center justify-between pt-3 border-t border-zinc-100">
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
          <BookOpen size={13} strokeWidth={1.75} />
          {t('learn.unitsCount', { n: course.units_count || 0 })}
        </div>
        <ChevronRight
          size={16}
          className="text-zinc-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all"
        />
      </div>
    </Link>
  );
}
