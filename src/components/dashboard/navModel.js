/* ──────────────────────────────────────────────────────────────────
   Daybook — navigation model

   One source of truth for the desktop sidebar, the mobile drawer and
   the mobile tab bar, so a route never exists in one nav but not
   another. Reconstructed from your route table in AppBar.jsx — if
   your real NAV_SECTIONS differs, paste yours over the array below;
   everything else in this file keeps working.
   ────────────────────────────────────────────────────────────────── */
import {
  Calendar, CalendarCheck, BookOpen, BookMarked, Languages, Sparkles,
  GraduationCap, Repeat, Target, ClipboardList, History,
  Puzzle, AlertCircle, Shuffle, MessagesSquare, Mic, Radio, Flag,
  Compass, Swords, Backpack, Stamp, Trophy, ShoppingBag,
  HeartPulse, Wallet, Briefcase, LayoutGrid,
  Users, UserPlus, Rss,
  MessageCircle, UserCircle, Settings,
} from 'lucide-react';

export const NAV_SECTIONS = [
  {
    kind: 'link', id: 'today', to: '/',
    label: 'Home', labelKey: 'common.home',
    Icon: Calendar, ActiveIcon: CalendarCheck,
  },

  {
    kind: 'group', id: 'learn', label: 'Learn', labelKey: 'nav.learn', Icon: BookOpen,
    items: [
      { to: '/learn',              label: 'Overview',     labelKey: 'page.learn',         Icon: BookOpen },
      { to: '/learn/vocabulary',   label: 'Vocabulary',   labelKey: 'page.vocabulary',    Icon: Languages },
      { to: '/learn/stories',      label: 'Stories',      labelKey: 'page.stories',       Icon: BookMarked },
      { to: '/learn/achievements', label: 'Achievements', labelKey: 'page.achievements',  Icon: Sparkles },
    ],
  },
  {
    kind: 'group', id: 'school', label: 'School', labelKey: 'dashboard.school', Icon: GraduationCap,
    items: [
      { to: '/school',              label: 'Courses',      labelKey: 'page.school',      Icon: GraduationCap },
      { to: '/school/review',       label: 'Review',       labelKey: 'page.review',      Icon: Repeat },
      { to: '/school/mastery',      label: 'Mastery',      labelKey: 'page.mastery',     Icon: Target },
      { to: '/school/mock-exams',   label: 'Mock exams',   labelKey: 'page.mockExams',   Icon: ClipboardList },
      { to: '/school/exam-history', label: 'Exam history', labelKey: 'page.examHistory', Icon: History },
    ],
  },
  {
    kind: 'group', id: 'practice', label: 'Practice', labelKey: 'page.practice', Icon: Puzzle,
    items: [
      { to: '/practice',           label: 'Overview',    labelKey: 'page.practice',   Icon: Puzzle },
      { to: '/practice/mistakes',  label: 'Mistakes',    labelKey: 'page.mistakes',   Icon: AlertCircle },
      { to: '/practice/match',     label: 'Match',       labelKey: 'page.match',      Icon: Shuffle },
      { to: '/practice/roleplay',  label: 'Roleplay',    labelKey: 'page.roleplay',   Icon: MessagesSquare },
      { to: '/practice/speaking',  label: 'Speaking',    labelKey: 'page.speaking',   Icon: Mic },
      { to: '/practice/radio',     label: 'Radio',       labelKey: 'page.radio',      Icon: Radio },
      { to: '/practice/quests',    label: 'Side quests', labelKey: 'page.sideQuests', Icon: Flag },
    ],
  },
  {
    kind: 'group', id: 'play', label: 'Play', labelKey: 'nav.play', Icon: Compass,
    items: [
      { to: '/adventure',                label: 'Adventure',   labelKey: 'page.adventure',   Icon: Compass },
      { to: '/adventure/quests',         label: 'Quests',      labelKey: 'page.quests',      Icon: Swords },
      { to: '/adventure/inventory',      label: 'Inventory',   labelKey: 'page.inventory',   Icon: Backpack },
      { to: '/adventure/passport',       label: 'Passport',    labelKey: 'page.passport',    Icon: Stamp },
      { to: '/gamification/leaderboard', label: 'Leaderboard', labelKey: 'page.leaderboard', Icon: Trophy },
      { to: '/gamification/shop',        label: 'Shop',        labelKey: 'page.shop',        Icon: ShoppingBag },
    ],
  },
  {
    kind: 'group', id: 'life', label: 'Life', labelKey: 'nav.life', Icon: LayoutGrid,
    items: [
      { to: '/body',    label: 'Body',    labelKey: 'page.body',    Icon: HeartPulse, tone: 'sky' },
      { to: '/ledger',  label: 'Ledger',  labelKey: 'page.ledger',  Icon: Wallet,     tone: 'amber' },
      { to: '/work',    label: 'Work',    labelKey: 'page.work',    Icon: Briefcase,  tone: 'violet' },
      { to: '/widgets', label: 'Widgets', labelKey: 'page.widgets', Icon: LayoutGrid },
    ],
  },
  {
    kind: 'group', id: 'people', label: 'People', labelKey: 'nav.people', Icon: Users,
    items: [
      { to: '/social',         label: 'Social',  labelKey: 'page.social',  Icon: Users },
      { to: '/social/friends', label: 'Friends', labelKey: 'page.friends', Icon: UserPlus },
      { to: '/social/feed',    label: 'Feed',    labelKey: 'page.feed',    Icon: Rss },
    ],
  },

  { kind: 'link', id: 'chat',     to: '/chat',     label: 'Chat',     labelKey: 'nav.chat',          Icon: MessageCircle, badge: 'chat' },
  { kind: 'link', id: 'profile',  to: '/profile',  label: 'Profile',  labelKey: 'dashboard.profile', Icon: UserCircle },
  { kind: 'link', id: 'settings', to: '/settings', label: 'Settings', labelKey: 'page.settings',     Icon: Settings },
];

/* The five that earn a thumb-sized tab. `covers` keeps the tab lit while
   the person is deeper in that part of the app. */
export const MOBILE_TABS = [
  { id: 'home',    to: '/',        labelKey: 'common.home',       label: 'Home',    Icon: Calendar,      ActiveIcon: CalendarCheck, exact: true },
  { id: 'learn',   to: '/learn',   labelKey: 'nav.learn',         label: 'Learn',   Icon: BookOpen,      covers: ['/practice'] },
  { id: 'school',  to: '/school',  labelKey: 'dashboard.school',  label: 'School',  Icon: GraduationCap },
  { id: 'chat',    to: '/chat',    labelKey: 'nav.chat',          label: 'Chat',    Icon: MessageCircle, badge: 'chat' },
  { id: 'profile', to: '/profile', labelKey: 'dashboard.profile', label: 'You',     Icon: UserCircle,    covers: ['/settings', '/social', '/gamification'] },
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
  return new Set(['learn', 'school']);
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