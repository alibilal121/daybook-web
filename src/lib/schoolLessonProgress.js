const clamp=n=>Math.max(0,Math.min(100,Number.isFinite(n)?n:0));
export function lessonProgress(state,scrollPercent=0,content){
 const tasks=Array.isArray(state?.tasks)?state.tasks.filter(t=>['answer','writing'].includes(t.kind)):null;
 const predicted=(content?.blocks||[]).filter(b=>['custom.quiz','custom.trueFalse','custom.matching','custom.writing','custom.exercise'].includes(b.type)||b.props?.physicsRole==='quiz').length;
 const total=tasks?tasks.length:Math.max(0,Number(state?.total)||predicted);
 const completed=tasks?tasks.filter(t=>t.completed===true).length:Math.min(total,Math.max(0,Number(state?.completed)||0));
 return total>0?{mode:'activities',total,completed,percent:Math.round(clamp(completed/total*100))}:{mode:'reading',total:0,completed:0,percent:Math.round(clamp(Number(scrollPercent)))};
}
export function scrollPercent({top,height,viewportTop=0,viewportHeight}){
 if(![top,height,viewportTop,viewportHeight].every(Number.isFinite)||height<=0||viewportHeight<=0)return 0;
 const distance=height-viewportHeight;
 return distance<=1?100:Math.round(clamp((viewportTop-top)/distance*100));
}
export function lessonBookPath(lesson){
 if(lesson?.source==='marketplace'&&lesson.book_id)return '/library/'+encodeURIComponent(lesson.book_id);
 if(lesson?.grade_id&&lesson?.subject_id)return '/school/subjects/'+encodeURIComponent(lesson.grade_id)+'/'+encodeURIComponent(lesson.subject_id);
 if(lesson?.book_id)return '/library/'+encodeURIComponent(lesson.book_id);
 return null;
}
