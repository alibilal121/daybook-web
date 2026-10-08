// Bundled copy of the interface text the app needs even when the server has no string for a key
// (or the device is offline on the very first visit). Server strings always win; this only fills gaps.
// Keep both languages in step: every key must exist in `ar` and `en`.
import extra from './fallback.extra.js';

const nav = {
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
