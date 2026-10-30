// A read-only summary. Opening it never finishes a lesson or grants rewards.
export function lessonRewardSummary(state,nextLesson,finishResult){
 const total=Math.max(0,Number(state?.total)||0),correct=Math.min(total,Math.max(0,Number(state?.completed)||0));
 return {...(finishResult||{}),
  xp_earned:Math.max(0,Number(state?.rewards?.xp_earned)||0,Number(finishResult?.total_xp_earned)||0),
  gems_earned:Math.max(0,Number(state?.rewards?.gems_earned)||0,Number(finishResult?.total_gems_earned)||0),
  lesson_completed:total>0&&correct===total,
  score:total?correct/total:0,
  stats:{all_time_total:total,all_time_correct:correct},
  next_lesson:nextLesson||null};
}

export function navigationLessonReward(state,baseline,nextLesson,finishResult){
 const cumulative={xp_earned:Math.max(0,Number(state?.rewards?.xp_earned)||0,Number(finishResult?.total_xp_earned)||0),gems_earned:Math.max(0,Number(state?.rewards?.gems_earned)||0,Number(finishResult?.total_gems_earned)||0)};
 const delta={xp_earned:baseline?Math.max(0,cumulative.xp_earned-(Number(baseline.xp_earned)||0)):0,gems_earned:baseline?Math.max(0,cumulative.gems_earned-(Number(baseline.gems_earned)||0)):0};
 return {show:delta.xp_earned>0,cumulative,result:lessonRewardSummary({...state,rewards:delta},nextLesson,{...finishResult,total_xp_earned:delta.xp_earned,total_gems_earned:delta.gems_earned})};
}
