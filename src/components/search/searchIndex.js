// searchIndex.js — flat list of every reachable feature/page.
// `label` and `section` are translation KEYS, resolved via tr() at render.

export const SEARCH_INDEX = [
  // ── Daily ──
  { section: 'search.sectionDaily', label: 'nav.home',     to: '/',         keywords: 'home dashboard today' },
  { section: 'search.sectionDaily', label: 'page.body',    to: '/body',     keywords: 'health fitness body' },
  { section: 'search.sectionDaily', label: 'page.ledger',  to: '/ledger',   keywords: 'money finance ledger' },
  { section: 'search.sectionDaily', label: 'page.work',    to: '/work',     keywords: 'work tasks projects' },
  { section: 'search.sectionDaily', label: 'page.widgets', to: '/widgets',  keywords: 'widgets dashboard' },

  // ── Language ──
  { section: 'search.sectionLanguage', label: 'nav.learn',                to: '/learn',                 keywords: 'learn courses language' },
  { section: 'search.sectionLanguage', label: 'profile.vocabulary',       to: '/learn/vocabulary',      keywords: 'words vocabulary' },
  { section: 'search.sectionLanguage', label: 'learn.stories',            to: '/learn/stories',         keywords: 'reading stories' },
  { section: 'search.sectionLanguage', label: 'profile.achievements',     to: '/learn/achievements',    keywords: 'badges achievements' },
  { section: 'search.sectionLanguage', label: 'nav.practice',             to: '/practice',              keywords: 'practice drills' },
  { section: 'search.sectionLanguage', label: 'practice.mistakes',        to: '/review?tab=mistakes',  keywords: 'errors mistakes review' },
  { section: 'search.sectionLanguage', label: 'game.matchMadness',        to: '/practice/match',        keywords: 'matching game quick reflex' },
  { section: 'search.sectionLanguage', label: 'practice.speaking',        to: '/practice/speaking',     keywords: 'speak speech voice' },
  { section: 'search.sectionLanguage', label: 'practice.roleplay',        to: '/practice/roleplay',     keywords: 'roleplay scenarios chat' },
  { section: 'search.sectionLanguage', label: 'practice.radio',           to: '/practice/radio',        keywords: 'radio listening audio' },

  // ── Library ──
  { section: 'search.sectionLanguage', label: 'nav.library', to: '/library', keywords: 'library books reading pdf epub study' },

  // ── School ──
  { section: 'search.sectionSchool', label: 'nav.school',           to: '/school',                keywords: 'school curriculum grade subject' },
  { section: 'search.sectionSchool', label: 'page.review',          to: '/school/review',    keywords: 'school review srs spaced' },
  { section: 'search.sectionSchool', label: 'school.mockExams',     to: '/school/mock-exams',     keywords: 'exam mock test practice' },
  { section: 'search.sectionSchool', label: 'page.examHistory',     to: '/school/exam-history',   keywords: 'exam history results attempts' },
  { section: 'search.sectionSchool', label: 'school.mastery',       to: '/school/mastery',        keywords: 'mastery skills progress' },

  // ── Adventure ──
  { section: 'search.sectionAdventure', label: 'nav.adventure',     to: '/adventure',              keywords: 'adventure map game world' },
  { section: 'search.sectionAdventure', label: 'quests.title',      to: '/adventure/quests',       keywords: 'quests adventure log' },
  { section: 'search.sectionAdventure', label: 'nav.inventory',     to: '/adventure/inventory',    keywords: 'inventory items bag' },
  { section: 'search.sectionAdventure', label: 'nav.passport',      to: '/adventure/passport',     keywords: 'passport travel world' },
  { section: 'search.sectionAdventure', label: 'adventure.avatar',  to: '/adventure/avatar',       keywords: 'avatar character customize' },

  // ── Game ──
  { section: 'search.sectionGame', label: 'profile.leaderboard', to: '/gamification/leaderboard', keywords: 'leaderboard ranking top' },
  { section: 'search.sectionGame', label: 'today.quests',        to: '/gamification/quests',      keywords: 'quests daily tasks' },
  { section: 'search.sectionGame', label: 'nav.shop',            to: '/gamification/shop',        keywords: 'shop gems buy store' },

  // ── Social ──
  { section: 'search.sectionSocial', label: 'auto.friends',  to: '/social/friends',  keywords: 'friends compare' },
  { section: 'search.sectionSocial', label: 'auto.activity', to: '/social/feed',     keywords: 'activity feed updates' },

  // ── Chat ──
  { section: 'search.sectionChat', label: 'chat.title',   to: '/chat',           keywords: 'messages chat conversation' },
  { section: 'search.sectionChat', label: 'chat.new',     to: '/chat/new',       keywords: 'start new chat' },
  { section: 'search.sectionChat', label: 'chat.starredMessages', to: '/chat/starred', keywords: 'starred saved' },

  // ── Account ──
  { section: 'search.sectionAccount', label: 'nav.profile',         to: '/profile',         keywords: 'me profile stats' },
  { section: 'search.sectionAccount', label: 'nav.settings',        to: '/settings',        keywords: 'settings preferences' },
  { section: 'search.sectionAccount', label: 'settings.blockedUsers', to: '/settings/blocked', keywords: 'blocked users privacy' },
];
