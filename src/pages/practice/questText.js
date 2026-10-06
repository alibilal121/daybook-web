import { useLocale } from '../../contexts/LocaleContext';

// Server translations win when present; otherwise fall back to this table.
// (t() returns the key itself for a missing string, so `t(k) || 'x'` never falls back.)
const TEXT = {
  sideQuests: ['Side quests', 'المهام الجانبية'],
  quickChallenges: ['Quick challenges', 'تحديات سريعة'],
  bannerDesc: ['Fast exercises to sharpen your skills between lessons.', 'تمارين سريعة لتقوية مهاراتك بين الدروس.'],
  allQuests: ['All quests', 'كل المهام'],
  noQuests: ['No quests yet', 'لا توجد مهام بعد'],
  checkBack: ['Check back soon for new challenges', 'عد قريبًا لتجد تحديات جديدة'],
  backToPractice: ['Back to practice', 'العودة إلى التدريب'],
  available: ['available', 'متاحة'],
  done: ['Done', 'مكتمل'],
  questions: ['questions', 'أسئلة'],
  noExercises: ['No exercises available for this quest', 'لا توجد تمارين متاحة لهذه المهمة'],
  loadFailed: ['Could not load this quest. Check your connection and try again.', 'تعذر تحميل المهمة. تحقق من اتصالك وحاول مجددًا.'],
  back: ['Back to quests', 'العودة إلى المهام'],
  quit: ['Quit quest', 'إنهاء المهمة'],
  quitConfirm: ['Quit this quest? Your progress will be lost.', 'إنهاء المهمة؟ سيتم فقدان تقدمك.'],
  question: ['Question', 'السؤال'],
  of: ['of', 'من'],
  timeLeft: ['Time left', 'الوقت المتبقي'],
  seconds: ['s', 'ث'],
  listen: ['Play audio', 'تشغيل الصوت'],
  trueLabel: ['True', 'صحيح'],
  falseLabel: ['False', 'خطأ'],
  check: ['Check', 'تحقق'],
  next: ['Continue', 'متابعة'],
  reset: ['Reset', 'إعادة'],
  tapWords: ['Tap the words in the right order', 'اضغط على الكلمات بالترتيب الصحيح'],
  matchHint: ['Match each item with its meaning', 'طابق كل عنصر مع معناه'],
  correct: ['Correct!', 'أحسنت!'],
  wrong: ['Not quite', 'ليست صحيحة'],
  answerWas: ['Answer', 'الإجابة'],
  results: ['Quest complete', 'اكتملت المهمة'],
  timeUp: ["Time's up", 'انتهى الوقت'],
  score: ['correct answers', 'إجابات صحيحة'],
  xpEarned: ['XP earned', 'نقاط الخبرة'],
  tryAgain: ['Try again', 'حاول مجددًا'],
  allQuestsBtn: ['All quests', 'كل المهام'],
  perfect: ['Perfect run!', 'أداء مثالي!'],
  keyHint: ['Tip: press 1–4 to answer, Enter to continue', 'نصيحة: اضغط 1–4 للإجابة، وEnter للمتابعة'],
};

export function useQuestText() {
  const { t, locale } = useLocale();
  const isAr = (locale || '').startsWith('ar');
  const q = (id) => {
    const [en, ar] = TEXT[id];
    const key = `quests.${id}`;
    const out = t(key);
    return out && out !== key ? out : (isAr ? ar : en);
  };
  return { q, isAr };
}
