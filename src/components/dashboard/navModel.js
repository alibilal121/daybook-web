/* ──────────────────────────────────────────────────────────────────
   Daybook — navigation model

   One source of truth for the desktop sidebar, the mobile drawer and
   the mobile tab bar, so a route never exists in one nav but not
   another. Reconstructed from your route table in AppBar.jsx — if
   your real NAV_SECTIONS differs, paste yours over the array below;
   everything else in this file keeps working.
   ────────────────────────────────────────────────────────────────── */
import {
  Calendar, CalendarCheck, Library, BookOpen, BookMarked, Languages,
  GraduationCap, RotateCcw, Target, ClipboardList, Ear,
  Dumbbell, LayoutList, Mic, Drama, Shuffle, Radio, Flag,
  Gamepad2, Compass, Swords, Backpack, Stamp,
  TrendingUp, ListChecks, Medal, Trophy, Gem,
  LayoutGrid, HeartPulse, Wallet, Briefcase, LayoutDashboard,
  Users, HeartHandshake, UserPlus, Rss,
  MessageCircle, UserCircle, Settings, Book,
} from 'lucide-react';

// Kept 1:1 with Flutter lib/screens/dashboard/dashboard_screen.dart.
// Rules: no item reuses its group's icon, no two items share an icon,
// and every destination appears once. Old routes that were folded in
// (/school/review, /practice/mistakes, /school/exam-history, /learn/review)
// still resolve — see the redirects in App.jsx.
export const NAV_SECTIONS = [
  {
    kind: 'link', id: 'today', to: '/',
    label: 'Home', labelKey: 'nav.coherent.home',
    Icon: Calendar, ActiveIcon: CalendarCheck,
  },

  // Books you own (free or bought) live in the Library, whether or not you are in school.
  { kind: 'link', id: 'library', to: '/library', label: 'Library', labelKey: 'nav.coherent.library', Icon: Book },

  // Language learning and School are separate products with their own features; they never share a group.
  {
    kind: 'group', id: 'languages', label: 'Languages', labelKey: 'nav.coherent.languages', Icon: Languages,
    items: [
      { to: '/learn',             label: 'Courses',    labelKey: 'nav.coherent.courses',     Icon: BookOpen },
      { to: '/review',            label: 'Word review',     labelKey: 'nav.coherent.wordReview',  Icon: RotateCcw },
      { to: '/learn/hear-it',     label: 'Listening',    labelKey: 'nav.coherent.listening',      Icon: Ear },
      { to: '/learn/vocabulary',  label: 'Vocabulary', labelKey: 'nav.coherent.vocabulary', Icon: BookMarked },
      { to: '/learn/stories',     label: 'Stories',    labelKey: 'nav.coherent.stories',    Icon: Library },
    ],
  },
  {
    kind: 'group', id: 'school', label: 'School', labelKey: 'nav.coherent.school', Icon: GraduationCap,
    items: [
      { to: '/school',            label: 'Subjects',   labelKey: 'nav.coherent.subjects',      Icon: LayoutList },
      { to: '/school/review',     label: 'Lesson review', labelKey: 'nav.coherent.lessonReview',  Icon: RotateCcw },
      { to: '/school/mock-exams', label: 'Practice exams', labelKey: 'nav.coherent.practiceExams',    Icon: ClipboardList },
      { to: '/school/mastery',    label: 'Subject mastery', labelKey: 'nav.coherent.mastery',      Icon: Target },
    ],
  },
  {
    kind: 'group', id: 'practice', label: 'Practice', labelKey: 'nav.coherent.practice', Icon: Dumbbell,
    items: [
      { to: '/practice',          label: 'Exercises', labelKey: 'nav.coherent.exercises', Icon: LayoutList },
      { to: '/practice/speaking', label: 'Speaking',     labelKey: 'nav.coherent.speaking',   Icon: Mic },
      { to: '/practice/roleplay', label: 'Roleplay scenarios',     labelKey: 'nav.coherent.roleplay',   Icon: Drama },
      { to: '/practice/match',    label: 'Matching',        labelKey: 'nav.coherent.matching',      Icon: Shuffle },
      { to: '/practice/radio',    label: 'Radio',        labelKey: 'nav.coherent.radio',      Icon: Radio },
      { to: '/practice/quests',   label: 'Challenges',   labelKey: 'nav.coherent.challenges',  Icon: Flag },
    ],
  },
  {
    kind: 'group', id: 'play', label: 'Games', labelKey: 'nav.coherent.play', Icon: Gamepad2,
    items: [
      { to: '/adventure',           label: 'Adventure',        labelKey: 'nav.coherent.adventure',     Icon: Compass },
      { to: '/adventure/quests',    label: 'Adventure quests', labelKey: 'nav.coherent.adventureQuests', Icon: Swords },
      { to: '/adventure/inventory', label: 'Backpack',        labelKey: 'nav.coherent.inventory',     Icon: Backpack },
      { to: '/adventure/passport',  label: 'Travel passport',         labelKey: 'nav.coherent.passport',      Icon: Stamp },
    ],
  },
  {
    kind: 'group', id: 'progress', label: 'Progress', labelKey: 'nav.coherent.progress', Icon: TrendingUp,
    items: [
      { to: '/gamification/quests',      label: 'Daily tasks', labelKey: 'nav.coherent.dailyQuests',  Icon: ListChecks },
      { to: '/learn/achievements',       label: 'Achievements', labelKey: 'nav.coherent.achievements', Icon: Medal },
      { to: '/gamification/leaderboard', label: 'Rankings',  labelKey: 'nav.coherent.leaderboard',  Icon: Trophy },
      { to: '/gamification/shop',        label: 'Shop',         labelKey: 'nav.coherent.shop',         Icon: Gem },
    ],
  },
  {
    kind: 'group', id: 'life', label: 'Daily life', labelKey: 'nav.coherent.life', Icon: LayoutGrid,
    items: [
      { to: '/body',    label: 'Health',    labelKey: 'nav.coherent.health',    Icon: HeartPulse,      tone: 'sky' },
      { to: '/ledger',  label: 'Finances',  labelKey: 'nav.coherent.finances',  Icon: Wallet,          tone: 'amber' },
      { to: '/work',    label: 'Work',    labelKey: 'nav.coherent.work',    Icon: Briefcase,       tone: 'violet' },
      { to: '/widgets', label: 'Tools', labelKey: 'nav.coherent.tools', Icon: LayoutDashboard },
    ],
  },
  {
    kind: 'group', id: 'people', label: 'Social', labelKey: 'nav.coherent.people', Icon: Users,
    items: [
      { to: '/social',         label: 'Community', labelKey: 'nav.coherent.community', Icon: HeartHandshake },
      { to: '/social/friends', label: 'Friends',   labelKey: 'nav.coherent.friends',  Icon: UserPlus },
      { to: '/social/feed',    label: 'Activity feed',      labelKey: 'nav.coherent.feed',     Icon: Rss },
    ],
  },

  { kind: 'link', id: 'chat',     to: '/chat',     label: 'Messages',     labelKey: 'nav.coherent.messages',          Icon: MessageCircle, badge: 'chat' },
  { kind: 'link', id: 'profile',  to: '/profile',  label: 'Account',  labelKey: 'nav.coherent.account', Icon: UserCircle },
  { kind: 'link', id: 'settings', to: '/settings', label: 'Settings', labelKey: 'nav.coherent.settings',     Icon: Settings },
];

/* The five that earn a thumb-sized tab. `covers` keeps the tab lit while
   the person is deeper in that part of the app. */

export const MOBILE_TABS = [
  { id: 'home',     to: '/',        labelKey: 'nav.coherent.home',       label: 'Home',     Icon: Calendar,       ActiveIcon: CalendarCheck, exact: true },
  { id: 'learning', to: '/learn',   labelKey: 'nav.coherent.languages', label: 'Languages', Icon: BookOpen,    covers: ['/practice', '/review'] },
  { id: 'school',   to: '/school',  labelKey: 'nav.coherent.school',  label: 'School',   Icon: GraduationCap },
  { id: 'chat',     to: '/chat',    labelKey: 'nav.coherent.messages',          label: 'Messages',     Icon: MessageCircle,  badge: 'chat' },
  { id: 'profile',  to: '/profile', labelKey: 'nav.coherent.account', label: 'Account',      Icon: UserCircle,     covers: ['/settings', '/social', '/gamification'] },
];

/** Every leaf item, flattened — for search and active-route resolution. */
export const ALL_ITEMS = NAV_SECTIONS.flatMap((s) =>
  s.kind === 'link'
    ? [{ ...s, group: null }]
    : s.items.map((it) => ({ ...it, group: s.label, groupKey: s.labelKey, groupId: s.id }))
);

/** The deepest route that matches, so `/school` and `/school/review`
 *  never light up at the same time. */
export function activePath(pathname = '/') {
  let best = null;
  for (const it of ALL_ITEMS) {
    if (it.to === '/') continue;
    if (pathname === it.to || pathname.startsWith(it.to + '/')) {
      if (!best || it.to.length > best.length) best = it.to;
    }
  }
  if (!best && pathname === '/') return '/';
  return best;
}

export function isActiveItem(item, loc) {
  const pathname = typeof loc === 'string' ? loc : loc?.pathname || '/';
  return activePath(pathname) === item.to;
}

export function isTabActive(tab, pathname = '/') {
  if (tab.exact) return pathname === tab.to;
  if (pathname === tab.to || pathname.startsWith(tab.to + '/')) return true;
  return (tab.covers || []).some((p) => pathname === p || pathname.startsWith(p + '/'));
}

/* ── Open/closed groups, remembered between visits ── */
const GROUPS_KEY = 'daybook:nav-groups';

export function loadOpenGroups() {
  try {
    const raw = localStorage.getItem(GROUPS_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch { /* storage blocked — fall through to defaults */ }
  return new Set(['languages', 'school']);
}

export function saveOpenGroups(set) {
  try { localStorage.setItem(GROUPS_KEY, JSON.stringify([...set])); } catch { /* ignore */ }
}

/** Legal pages come back from the API with per-locale titles. */
export function pickTitle(page, lang = 'en') {
  if (!page) return '';
  return (
    page['title_' + lang] || page.title?.[lang] ||
    page.title_en || page.title?.en ||
    (typeof page.title === 'string' ? page.title : '') ||
    page.name || ''
  );
}