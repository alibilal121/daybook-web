const labels={
 ar:{
  'study.rulePractice':'تدرّب على القاعدة','study.read':'العودة إلى الشرح','study.choose':'اختر الكلمة',
  'study.blank':'الجزء {n} من القاعدة','study.check':'تحقّق','study.reset':'ابدأ من جديد','study.show':'اكشف الحل',
  'study.correct':'صحيح. استرجعت النموذج كاملاً.','study.again':'راجع الأجزاء المحددة ثم حاول مرة أخرى.',
  'study.ruleHelp':'استرجع الكلمات الأساسية من الذاكرة، ثم تحقّق من القاعدة.',
  'study.tablePractice':'صنّف الأمثلة من الذاكرة','study.tableRead':'عرض الجدول','study.item':'المثال {n} من {total}',
  'study.chooseAnalysis':'اختر التحليل المناسب لهذا المثال.','study.tryChoice':'هذا التحليل لمثال آخر. حاول مرة أخرى.',
  'study.next':'المثال التالي','study.previous':'المثال السابق','study.reveal':'اكشف التحليل',
  'study.predict':'توقّع التغيّر','study.compare':'اقرأ المقارنة','study.predictHelp':'غيّر صيغة الجملة، ثم اختر التفسير الذي يطابقها.',
  'study.tryPrediction':'قارن صيغة الجملة وعلاماتها ثم حاول مرة أخرى.','study.changeSentence':'غيّر صيغة الجملة',
  'study.grammarTable':'جدول القواعد','study.role':'الموقع الإعرابي','study.case':'العلامة أو المحل','study.reason':'التعليل',
  'study.tapWord':'اختر كلمة، واسترجع إعرابها قبل كشف التحليل.','study.tokenPractice':'اختبر الإعراب','study.tokenRead':'استكشف الكلمات',
  'study.chooseRole':'ما الموقع الإعرابي للكلمة المحددة؟','study.tryRole':'راجع موقع الكلمة في الجملة ثم حاول مرة أخرى.',
  'study.buildStart':'رتّب النموذج من الذاكرة','study.buildHelp':'اقرأ نموذج الدرس، ثم أعد بناءه بترتيبه نفسه. قد توجد صيغ صحيحة أخرى؛ هذا تدريب على النموذج المعروض.',
  'study.model':'نموذج الدرس','study.wordBank':'كلمات النموذج','study.answer':'الجملة التي كوّنتها','study.removeWord':'أعد الكلمة {word} إلى الكلمات المتاحة',
  'study.buildEmpty':'اختر الكلمات بالترتيب.','study.buildAgain':'أعد ترتيب الكلمات لتطابق نموذج الدرس.',
  'study.variant':'الصيغة {n}','study.session':'تدريب للتذكّر في هذه الجلسة',
 },
 en:{
  'study.rulePractice':'Recall the rule','study.read':'Back to explanation','study.choose':'Choose a word',
  'study.blank':'Rule blank {n}','study.check':'Check','study.reset':'Start again','study.show':'Reveal model',
  'study.correct':'Correct. You recalled the complete model.','study.again':'Review the marked parts and try again.',
  'study.ruleHelp':'Recall the key terms, then check the completed rule.',
  'study.tablePractice':'Classify from memory','study.tableRead':'Show table','study.item':'Example {n} of {total}',
  'study.chooseAnalysis':'Choose the analysis for this example.','study.tryChoice':'That analysis belongs to another example. Try again.',
  'study.next':'Next example','study.previous':'Previous example','study.reveal':'Reveal analysis',
  'study.predict':'Predict the change','study.compare':'Read comparison','study.predictHelp':'Change the sentence, then choose its matching explanation.',
  'study.tryPrediction':'Compare the sentence and its endings, then try again.','study.changeSentence':'Change the sentence form',
  'study.grammarTable':'Grammar table','study.role':'Grammatical role','study.case':'Case or marker','study.reason':'Reason',
  'study.tapWord':'Select a word and recall its analysis before revealing it.','study.tokenPractice':'Recall the analysis','study.tokenRead':'Explore words',
  'study.chooseRole':'What is the role of the selected word?','study.tryRole':'Review the word’s position in the sentence and try again.',
  'study.buildStart':'Rebuild the model from memory','study.buildHelp':'Read the lesson model, then reproduce its exact order. Other valid sentences may exist; this activity recalls the displayed model.',
  'study.model':'Lesson model','study.wordBank':'Model words','study.answer':'Your sentence','study.removeWord':'Return {word} to the available words',
  'study.buildEmpty':'Choose the words in order.','study.buildAgain':'Reorder the words to match the lesson model.',
  'study.variant':'Form {n}','study.session':'Memory practice for this session',
 }
};
export function arabicStudyText(lang,key,vars={}){
 let value=(labels[lang]||labels.ar)[key]||labels.en[key]||key;
 for(const [name,replacement]of Object.entries(vars))value=value.replaceAll('{'+name+'}',String(replacement));
 return value;
}
