import { makeUseText } from '../../lib/useText';

const TEXT = {
  title: ['Vocabulary', 'المفردات'],
  heroTag: ['Your vocabulary', 'مفرداتك'],
  heroTitle: ['Words you have learned', 'الكلمات التي تعلمتها'],
  heroDesc: ['Every word from the lessons you completed, ready to hear, search and review.', 'كل كلمة من الدروس التي أكملتها، جاهزة للاستماع والبحث والمراجعة.'],
  learned: ['Learned', 'تعلمتها'],
  courseWords: ['Course words', 'كلمات الدورة'],
  myWords: ['My words', 'كلماتي'],
  allWords: ['All course words', 'كل كلمات الدورة'],
  dueNow: ['Due for review', 'مستحقة للمراجعة'],
  courses: ['Courses', 'الدورات'],
  allCourses: ['All courses', 'كل الدورات'],
  search: ['Search words or translations', 'ابحث عن كلمة أو ترجمة'],
  noMatch: ['No words match your search', 'لا توجد كلمات تطابق بحثك'],
  empty: ['No learned words yet', 'لا توجد كلمات متعلَّمة بعد'],
  emptyDesc: ['Complete a lesson and its new words will appear here.', 'أكمل درسًا وستظهر كلماته الجديدة هنا.'],
  emptyCourse: ['This course has no words yet', 'لا توجد كلمات في هذه الدورة بعد'],
  goLearn: ['Go to lessons', 'الذهاب إلى الدروس'],
  loadFailed: ['Could not load your words. Check your connection and try again.', 'تعذر تحميل كلماتك. تحقق من اتصالك وحاول مجددًا.'],
  retry: ['Try again', 'حاول مجددًا'],
  showMore: ['Show more', 'عرض المزيد'],
  listen: ['Listen', 'استمع'],
  audioFailed: ['The recording could not play.', 'تعذّر تشغيل التسجيل.'],
  notLearned: ['Not learned yet', 'لم تتعلمها بعد'],
  words: ['words', 'كلمة'],
  showing: ['Showing', 'عرض'],
  of: ['of', 'من'],
  review: ['Review', 'المراجعة'],
};

export const useVocabText = makeUseText(TEXT, 'vocabx');
