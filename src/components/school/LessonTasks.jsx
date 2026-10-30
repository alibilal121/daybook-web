import {useEffect,useRef,useState,useCallback} from 'react';
import {schoolApi} from '../../api/school';
import {schoolLessonLabels} from '../../lib/schoolLessonText';
export function useLessonTasks(lessonId,lang){const [state,setState]=useState(null),[error,setError]=useState(false),[pending,setPending]=useState(0);const chain=useRef(Promise.resolve()),generation=useRef(0);const labels=schoolLessonLabels(lang);
 const refresh=useCallback(async()=>{const gen=generation.current;try{const s=await schoolApi.lessonActivity(lessonId);if(gen===generation.current){setState({...s,_lessonId:lessonId,read_retry:Date.now()});setError(false)}return s}catch(e){if(gen===generation.current)setError(true);throw e}},[lessonId]);
 useEffect(()=>{generation.current++;setState(null);setError(false);setPending(0);chain.current=Promise.resolve();refresh().catch(()=>{});return()=>{generation.current++}},[refresh]);
 useEffect(()=>{const fn=()=>refresh().catch(()=>{});window.addEventListener('school:activity-refresh',fn);return()=>window.removeEventListener('school:activity-refresh',fn)},[refresh]);
 useEffect(()=>{const update=()=>{if(!document.hidden)refresh().catch(()=>{})};window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);const timer=setInterval(()=>{if(state?.tasks.some(t=>t.kind==='writing'&&t.review?.status==='pending'))update()},30000);return()=>{clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update)}},[refresh,state?.revision,state?.tasks.some(t=>t.kind==='writing'&&t.review?.status==='pending')]);
 const record=useCallback((task_id,body)=>{const gen=generation.current;setPending(n=>n+1);const job=chain.current.catch(()=>{}).then(()=>schoolApi.saveLessonTask(lessonId,task_id,{...body,revision:state?.revision})).then(s=>{if(gen===generation.current){setState({...s,_lessonId:lessonId,last_saved_task:task_id});setError(false)}return s}).catch(e=>{if(gen===generation.current)setError(true);throw e}).finally(()=>{if(gen===generation.current)setPending(n=>Math.max(0,n-1))});chain.current=job;return job},[lessonId,state?.revision]);
 return {flush:()=>chain.current,state,error,pending,record,refresh,labels,bridgeState:{...(state||{tasks:[],percent:0}),labels},canFinish:!!state?.can_finish&&!pending&&!error};}
export function MatchingTask({task,disabled,onSubmit,labels}){const [matched,setMatched]=useState(task.answer?.matched||{});return <div>{(task.pairs||[]).map((p,i)=><label key={i} style={{display:'flex',gap:12,alignItems:'center',marginBlock:8}}><span>{p.left}</span><select aria-label={p.left} value={matched[i]??''} disabled={disabled} onChange={e=>{const v=e.target.value;setMatched(m=>{const next={...m};if(v==='')delete next[i];else next[i]=Number(v);return next})}} className="rounded border border-line bg-surface p-3 text-ink"><option value="">—</option>{(task.pairs||[]).map((_,j)=>task.pairs.length-1-j).map(j=><option key={j} value={j}>{task.pairs[j].right}</option>)}</select></label>)}<button type="button" disabled={disabled||Object.keys(matched).length!==(task.pairs||[]).length} onClick={()=>onSubmit({matched})}>{labels.check}</button></div>}
export default function LessonTasks({learning,focusTask}){
 const {state,error,pending,refresh,labels:l}=learning;
 const missing=state?.tasks.filter(t=>!t.completed)||[];
 const jump=id=>window.dispatchEvent(new CustomEvent('school:jump-task',{detail:{task_id:id}}));
 useEffect(()=>{if(focusTask&&state)jump(focusTask)},[focusTask,state?.revision]);
 if(!error&&!pending)return null;
 return <div className="school-save-status" role={error?'alert':'status'}>
 {error?<span>{l.saveError} <button type="button" onClick={()=>refresh().catch(()=>{})}>{l.retry}</button></span>:l.saving}
 </div>;
}
