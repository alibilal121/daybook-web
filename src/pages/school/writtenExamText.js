import { useLocale } from '../../contexts/LocaleContext';
const TEXT = {
  followOriginal: ['التزم بالفروع المطلوبة في ورقة الأسئلة الأصلية.','Follow the requested branches in the original question paper.'],
  title: ['نتيجة الامتحان الكتابي','Written exam result'],
  originalPaper: ['ورقة الأسئلة الأصلية','Original question paper'],
  showOriginal: ['عرض ورقة الأسئلة الأصلية','Show original question paper'],
  fullImage: ['فتح الورقة بحجمها الكامل','Open full-size paper'],
  source: ['مصدر الورقة الأصلية','Original paper source'],
  intro: ['اكتب إجابتك الأصلية. إجاباتك تخضع للمراجعة البشرية. عند تفعيل التقييم بالذكاء الاصطناعي، تكون نتيجته تدريبية وتقديرية وليست درجة وزارية معتمدة.','Write your own answers. Human review is available. When AI feedback is enabled, its assessment is a practice estimate, not an official examination grade.'],
  writeAnswer: ['اكتب إجابتك هنا…','Write your answer here…'],
  answer: ['أجب عن','Answer'], of: ['من','of'], written: ['إجابة مكتوبة','answers written'],
  removeExtra: ['احذف الإجابات الإضافية قبل التسليم.','Remove extra answers before submitting.'],
  points: ['درجة','points'], reviewed: ['تمت المراجعة البشرية','Human review completed'],
  estimated: ['تقييم تدريبي تقديري بالذكاء الاصطناعي','Estimated AI practice assessment'],
  submitted: ['تم حفظ إجاباتك وإرسالها للمراجعة البشرية','Your answers are saved and awaiting human review'],
  pending: ['لن تظهر درجة نهائية قبل المراجعة. يمكنك العودة إلى هذه النتيجة لاحقاً.','Your final score will appear after review. You can return to this result later.'],
  generating: ['جارٍ إعداد الملاحظات التدريبية…','Preparing practice feedback…'],
  aiFailed: ['تعذر التقييم الآلي. إجاباتك محفوظة ومتاحة للمراجع البشري.','AI feedback was unavailable. Your answers remain saved for human review.'],
  refresh: ['تحديث النتيجة','Refresh result'], back: ['العودة إلى امتحانات كتبي','Back to my book exams'],
  aiFeedback: ['ملاحظات تدريبية بالذكاء الاصطناعي — تقديرية','AI practice feedback — estimated'],
  humanOverride: ['يستطيع المراجع البشري تعديل هذا التقدير.','A human reviewer can revise this estimate.'],
  unanswered: ['لم تتم الإجابة','Not answered'], estimate: ['تقدير تدريبي','Practice estimate'],
  reference: ['الجواب المرجعي','Reference answer'], bookExams: ['امتحانات كتبي','My book exams'],
};
export function useWrittenText() {
  const { locale } = useLocale();
  return key => TEXT[key]?.[locale === 'ar' ? 0 : 1] || key;
}
