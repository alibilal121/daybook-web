import { Link, useLocation } from 'react-router-dom';
import { Search, Menu, Globe } from 'lucide-react';

/* ── project wiring — keep your own paths if these differ ────────── */
import { useLocale } from '../contexts/LocaleContext';
import { usePageTitle } from '../contexts/PageTitleContext';
import NotificationBell from './notifications/NotificationBell';
/* ───────────────────────────────────────────────────────────────── */

// Exact match — sub-routes that need a specific title
const TITLES_EXACT = {
  '/': null, // '/' always shows 'Home' via the isHome branch below
  '/body': 'page.body',
  '/ledger': 'page.ledger',
  '/work': 'page.work',
  '/widgets': 'page.widgets',
  '/chat': 'page.chat',
  '/chat/new': 'page.newChat',
  '/chat/group': 'page.newGroup',
  '/chat/search': 'page.search',
  '/chat/starred': 'page.starred',
  '/learn': 'page.learn',
  '/learn/vocabulary': 'page.vocabulary',
  '/learn/stories': 'page.stories',
  '/learn/achievements': 'page.achievements',
  '/social': 'page.social',
  '/social/friends': 'page.friends',
  '/social/feed': 'page.feed',
  '/profile': 'page.profile',
  '/settings': 'page.settings',
  '/settings/blocked': 'page.blocked',
  '/practice': 'page.practice',
  '/practice/mistakes': 'page.mistakes',
  '/review': 'page.review',
  '/learn/hear-it': 'nav.hearIt',
  '/practice/match': 'page.match',
  '/practice/roleplay': 'page.roleplay',
  '/practice/speaking': 'page.speaking',
  '/practice/radio': 'page.radio',
  '/practice/quests': 'page.sideQuests',
  '/school': 'page.school',
  '/school/review': 'page.review',
  '/school/mastery': 'page.mastery',
  '/school/mock-exams': 'page.mockExams',
  '/school/exam-history': 'page.examHistory',
  '/adventure': 'page.adventure',
  '/adventure/avatar': 'page.avatar',
  '/adventure/avatar-select': 'page.avatar',
  '/adventure/quests': 'page.quests',
  '/adventure/inventory': 'page.inventory',
  '/adventure/passport': 'page.passport',
  '/gamification/leaderboard': 'page.leaderboard',
  '/gamification/shop': 'page.shop',
  '/gamification/quests': 'page.gamificationQuests',
};

// Top-level prefix fallback
const TITLES_PREFIX = {
  '/body': 'page.body',
  '/ledger': 'page.ledger',
  '/work': 'page.work',
  '/widgets': 'page.widgets',
  '/chat': 'page.chat',
  '/learn': 'page.learn',
  '/social': 'page.social',
  '/profile': 'page.profile',
  '/settings': 'page.settings',
  '/practice': 'page.practice',
  '/school': 'page.school',
  '/adventure': 'page.adventure',
  '/gamification': 'page.gamification',
};

const EXACT_KEYS = Object.keys(TITLES_EXACT).sort((a, b) => b.length - a.length);

function getTitleKey(pathname) {
  if (TITLES_EXACT[pathname]) return TITLES_EXACT[pathname];
  for (const key of EXACT_KEYS) {
    if (key !== '/' && pathname.startsWith(key + '/')) return TITLES_EXACT[key];
  }
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return 'page.today';
  return TITLES_PREFIX['/' + segments[0]] || null;
}

function titleCaseLast(pathname) {
  const segs = pathname.split('/').filter(Boolean);
  if (segs.length === 0) return 'Home';
  const last = segs[segs.length - 1];
  const isHashOrSlug =
    last.length >= 40 ||
    /^[0-9a-f-]{20,}$/i.test(last) ||
    last.startsWith('lesson-') ||
    last.startsWith('unit-') ||
    last.startsWith('course-');
  return (isHashOrSlug ? segs[0] : last)
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' ');
}

export default function AppBar({ compact = false, onOpenMenu, onOpenSearch } = {}) {
  const loc = useLocation();
  const { t, lang } = useLocale();
  const {
    title: customTitle,
    backTo,
    icon: customIcon,
    subtitle: customSubtitle,
    rightAction: customRightAction,
    titleTrailing: customTitleTrailing,
  } = usePageTitle();

  const label = (key, fallback) => {
    const v = key ? t(key) : null;
    return v && v !== key ? v : fallback;
  };

  const isHome = loc.pathname === '/';
  const key = getTitleKey(loc.pathname);
  const translated = isHome ? label('common.home', 'Home') : (key ? t(key) : null);
  const fallback = translated && translated !== key ? translated : titleCaseLast(loc.pathname);
  const title = customTitle || fallback;

  return (
    <header className="calm-appbar z-30 h-14 shrink-0 border-b border-line bg-surface md:h-16">
      <div className="flex h-full items-center justify-between gap-3 px-3 md:px-7">

        {/* Left — where you are */}
        <div className="flex min-w-0 items-center gap-2">
          {compact && (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label={label('nav.openMenu', 'Open menu')}
              className="-ms-1 shrink-0 rounded-xl p-2 text-slate transition-colors active:bg-raised"
            >
              <Menu size={22} strokeWidth={2} />
            </button>
          )}

          {customIcon && (
            <span className="shrink-0 text-xl leading-none" aria-hidden="true">{customIcon}</span>
          )}

          {customTitleTrailing && (
            <span className="shrink-0">{customTitleTrailing}</span>
          )}

          <div className="flex min-w-0 items-center gap-3">
            <h1 dir="auto" className="truncate text-lg font-extrabold tracking-tight text-ink md:text-xl">
              {title}
            </h1>

            {customSubtitle && (
              <span dir="auto" className="hidden shrink-0 rounded-full bg-raised px-2.5 py-0.5 text-[11px] font-bold text-mute tabular-nums sm:inline-block">
                {customSubtitle}
              </span>
            )}
          </div>
        </div>

        {/* Right — what you can do here */}
        <div className="flex shrink-0 items-center gap-1">
          {customRightAction}

          {/* Desktop keeps search in the sidebar; the phone needs it up here. */}
          {compact && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={label('appbar.search', 'Search')}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate transition-colors active:bg-raised"
            >
              <Search size={20} strokeWidth={2} />
            </button>
          )}

          <NotificationBell />
        </div>
      </div>
    </header>
  );
}