// Bundled copy of the interface text the app needs even when the server has no string for a key
// (or the device is offline on the very first visit). Server strings always win; this only fills gaps.
// Keep both languages in step: every key must exist in `ar` and `en`.
import extra from './fallback.extra.js';

const nav = {
  "settings.desktop.subtitle": ["Manage your account, learning and privacy.", "إدارة حسابك وتفضيلات التعلّم والخصوصية."],
  "settings.desktop.onlineStatus": ["Online status", "حالة الاتصال"],
  "settings.desktop.onlineStatusHelp": ["Let others see your online status and last seen time.", "السماح للآخرين برؤية حالة اتصالك وآخر ظهور."],
  "settings.desktop.timeFormat": ["Time format", "تنسيق الوقت"],
  "settings.desktop.timeFormatHelp": ["Choose how message times are displayed.", "اختر طريقة عرض وقت الرسائل."],
  "settings.desktop.hours24": ["24-hour", "٢٤ ساعة"],
  "settings.desktop.hours12": ["12-hour", "١٢ ساعة"],

  "nav.coherent.languages": ["Languages", "اللغات"],
  "nav.coherent.school": ["School", "الدراسة"],
  "nav.coherent.practice": ["Practice", "التدريب"],
  "nav.coherent.play": ["Games", "الألعاب"],
  "nav.coherent.progress": ["Progress", "التقدّم"],
  "nav.coherent.life": ["Daily life", "الحياة اليومية"],
  "nav.coherent.people": ["Social", "التواصل"],
  "nav.coherent.home": ["Home", "الرئيسية"],
  "nav.coherent.library": ["Library", "المكتبة"],
  "nav.coherent.courses": ["Courses", "الدورات"],
  "nav.coherent.wordReview": ["Word review", "مراجعة الكلمات"],
  "nav.coherent.listening": ["Listening", "الاستماع"],
  "nav.coherent.vocabulary": ["Vocabulary", "المفردات"],
  "nav.coherent.stories": ["Stories", "القصص"],
  "nav.coherent.subjects": ["Subjects", "المواد"],
  "nav.coherent.lessonReview": ["Lesson review", "مراجعة الدروس"],
  "nav.coherent.practiceExams": ["Practice exams", "الاختبارات"],
  "nav.coherent.mastery": ["Subject mastery", "إتقان المواد"],
  "nav.coherent.exercises": ["Exercises", "التمارين"],
  "nav.coherent.speaking": ["Speaking", "التحدّث"],
  "nav.coherent.roleplay": ["Roleplay scenarios", "المواقف الحوارية"],
  "nav.coherent.matching": ["Matching", "المطابقة"],
  "nav.coherent.radio": ["Radio", "الراديو"],
  "nav.coherent.challenges": ["Challenges", "التحدّيات"],
  "nav.coherent.adventure": ["Adventure", "المغامرة"],
  "nav.coherent.adventureQuests": ["Adventure quests", "مهام المغامرة"],
  "nav.coherent.inventory": ["Backpack", "الحقيبة"],
  "nav.coherent.passport": ["Travel passport", "جواز الرحلة"],
  "nav.coherent.dailyQuests": ["Daily tasks", "المهام اليومية"],
  "nav.coherent.achievements": ["Achievements", "الإنجازات"],
  "nav.coherent.leaderboard": ["Rankings", "الترتيب"],
  "nav.coherent.shop": ["Shop", "المتجر"],
  "nav.coherent.health": ["Health", "الصحة"],
  "nav.coherent.finances": ["Finances", "المالية"],
  "nav.coherent.work": ["Work", "العمل"],
  "nav.coherent.tools": ["Tools", "الأدوات"],
  "nav.coherent.community": ["Community", "المجتمع"],
  "nav.coherent.friends": ["Friends", "الأصدقاء"],
  "nav.coherent.feed": ["Activity feed", "آخر الأنشطة"],
  "nav.coherent.messages": ["Messages", "الرسائل"],
  "nav.coherent.account": ["Account", "الحساب"],
  "nav.coherent.settings": ["Settings", "الإعدادات"],
  "nav.coherent.search": ["Search", "البحث"],
  "nav.coherent.light": ["Light", "فاتح"],
  "nav.coherent.dark": ["Dark", "داكن"],
  "nav.coherent.appearance": ["Appearance", "المظهر"],
  "nav.coherent.lightMode": ["Light mode", "الوضع الفاتح"],
  "nav.coherent.darkMode": ["Dark mode", "الوضع الداكن"],

  'nav.schoolStudy': ['School', 'الدراسة'],
  'nav.studySubjects': ['Subjects', 'المواد الدراسية'],
  'nav.studyReview': ['Lesson review', 'مراجعة الدروس'],
  'nav.studyExams': ['Practice exams', 'اختبارات تدريبية'],
  'nav.studyProgress': ['Learning progress', 'تقدّمك الدراسي'],
  'notif.inboxUnread': ['Unread', 'غير مقروءة'],
  'notif.markAllRead': ['Mark all as read', 'قراءة الكل'],
  'notif.inboxChat': ['Messages', 'المحادثات'],

  'lesson.startActivity': ['Start activity', 'ابدأ النشاط'],
  'lesson.moveUp': ['Move up', 'حرّك إلى أعلى'],
  'lesson.moveDown': ['Move down', 'حرّك إلى أسفل'],
  'nav.languageLearning': ['Language learning', 'تعلّم اللغات'],
  'nav.courses': ['Courses', 'الدورات'],
  'nav.subjects': ['Subjects', 'المواد الدراسية'],
  'nav.schoolReview': ['Review', 'المراجعة'],
  'nav.wordReview': ['Review', 'المراجعة'],
  'nav.languagePractice': ['Language practice', 'تدريب اللغة'],
  'nav.practiceGroup': ['Practice', 'التدريب'],
  'nav.schoolGroup': ['School', 'المدرسة'],
  'nav.library': ['Library', 'المكتبة'],
};

const build = (index) => {
  const out = {};
  for (const [k, v] of Object.entries({ ...nav, ...extra })) out[k] = v[index];
  return out;
};

export const FALLBACK = { en: build(0), ar: build(1) };
