const en={
title:'Help improve Erydu',intro:'Report a verified error or suggest a useful, practical idea. Accepted contributions earn 30 days of Pro.',
rules:'The team reviews every submission. Rewards are for verified, useful contributions accepted by the team, not every submission. Only one reward is given for the same issue or idea. Your existing Pro membership is preserved; gift days wait until it ends.',
newReport:'Send a contribution',myReports:'My contributions',kind:'Contribution type',content_error:'Book or lesson error',app_problem:'App problem',idea:'Improvement idea',
reportTitle:'Short title',description:'What is wrong, or what is your idea?',descriptionHelp:'For a problem, include the steps, what you expected, and what actually happened.',
proposal:'Suggested correction or solution',evidence:'Evidence / reference',evidenceHelp:'Quote the relevant text, cite a reliable source, or paste a screenshot link. Do not include passwords or private information.',
grade:'Grade and branch',noGrade:'School grade not selected',book:'Exact book',chooseBook:'Choose your book',lesson:'Exact lesson',chooseLesson:'Choose the lesson',
bookReference:'Book title, edition or school year',pageReference:'Page and question / exercise number',noBooks:'No available lesson books found. Choose your school grade or add your book first.',
submit:'Submit for review',sending:'Sending…',sent:'Contribution received. You can follow its review below.',loadError:'Could not load contributions. Try again.',retry:'Try again',
empty:'You have no contributions yet.',new:'Received',reviewing:'Under review',accepted:'Accepted',duplicate:'Duplicate',declined:'Declined',rewarded:'Reward granted',
gift:'30 days of Pro',pendingGift:'For existing Pro members, the gift starts after their current membership ends.',
details:'Details and replies',reply:'Add information',replyPlaceholder:'Add the details requested by the team…',replySent:'Information sent.',team:'Erydu team',you:'You',
reportProblem:'Report a lesson problem',rewardNotice:'Rewards require team approval.',original:'Original report',reportId:'Report',cancel:'Cancel',
};
const ar={
title:'ساعدنا نطوّر إريدو',intro:'أبلغ عن خطأ حقيقي أو اقترح فكرة مفيدة وقابلة للتنفيذ. المساهمات المقبولة تحصل على 30 يومًا من Pro.',
rules:'يراجع الفريق كل مساهمة. المكافأة للمساهمات المفيدة التي يتم التحقق منها وقبولها، وليست لكل إرسال. تُمنح مكافأة واحدة فقط عن المشكلة أو الفكرة نفسها. نحافظ على اشتراكك الحالي؛ وتبدأ أيام الهدية بعد انتهائه.',
newReport:'أرسل مساهمتك',myReports:'مساهماتي',kind:'نوع المساهمة',content_error:'خطأ في كتاب أو درس',app_problem:'مشكلة في التطبيق',idea:'فكرة للتطوير',
reportTitle:'عنوان مختصر',description:'ما الخطأ أو ما فكرتك؟',descriptionHelp:'للمشكلات: اذكر خطوات ظهورها، وما توقّعت حدوثه، وما حدث فعليًا.',
proposal:'التصحيح أو الحل المقترح',evidence:'الدليل أو المرجع',evidenceHelp:'انقل النص المقصود، أو اذكر مصدرًا موثوقًا، أو أرفق رابط صورة للمشكلة. لا تذكر كلمات المرور أو المعلومات الخاصة.',
grade:'الصف والفرع',noGrade:'لم يُحدّد الصف الدراسي',book:'الكتاب بالتحديد',chooseBook:'اختر كتابك',lesson:'الدرس بالتحديد',chooseLesson:'اختر الدرس',
bookReference:'اسم الكتاب والطبعة أو السنة الدراسية',pageReference:'رقم الصفحة والسؤال أو التمرين',noBooks:'لا توجد كتب دروس متاحة. اختر صفك الدراسي أو أضف كتابك أولًا.',
submit:'إرسال للمراجعة',sending:'جارٍ الإرسال…',sent:'وصلتنا مساهمتك. يمكنك متابعة مراجعتها أدناه.',loadError:'تعذّر تحميل المساهمات. حاول مجددًا.',retry:'حاول مجددًا',
empty:'لم ترسل أي مساهمة بعد.',new:'تم الاستلام',reviewing:'قيد المراجعة',accepted:'مقبولة',duplicate:'مكررة',declined:'غير مقبولة',rewarded:'تم منح المكافأة',
gift:'30 يومًا من Pro',pendingGift:'إذا كان اشتراكك فعالًا، تبدأ الهدية بعد انتهاء عضويتك الحالية.',
details:'التفاصيل والردود',reply:'إضافة معلومات',replyPlaceholder:'أضف التفاصيل التي طلبها الفريق…',replySent:'تم إرسال المعلومات.',team:'فريق إريدو',you:'أنت',
reportProblem:'الإبلاغ عن مشكلة في الدرس',rewardNotice:'تُمنح المكافآت بعد موافقة الفريق.',original:'المساهمة الأصلية',reportId:'المساهمة',cancel:'إلغاء',
};
export const contributionText=lang=>lang==='ar'?ar:en;
