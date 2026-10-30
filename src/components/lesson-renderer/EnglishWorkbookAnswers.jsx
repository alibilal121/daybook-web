import {useEffect,useRef,useState} from 'react';
import {useParams} from 'react-router-dom';
import {schoolApi} from '../../api/school';

// Written submissions are stored as ungraded work, never displayed as correct.
export function EnglishWrittenAnswer({blockId,props:p,initialAnswer}){
 const {lessonId}=useParams(),l=p.labels;
 const saved=initialAnswer?.answer_json||{};
 const [text,setText]=useState(saved.text||''),[status,setStatus]=useState(saved.text?'saved':''),[busy,setBusy]=useState(false);
 const textarea=useRef(null);
 useEffect(()=>{setText(saved.text||'');setStatus(saved.text?'saved':'')},[blockId,saved.text]);
 const edit=value=>{setText(value);setStatus('')};
 async function save(){if(!text.trim()||busy)return;setBusy(true);try{
  await schoolApi.saveBlockAnswer(lessonId,blockId,{is_correct:false,answer_json:{text:text.trim(),grading:'ungraded',status:'submitted'}});
  setStatus('saved');window.dispatchEvent(new CustomEvent('school:activity-refresh'));
 }catch{setStatus('error')}finally{setBusy(false)}}
 const words=text.trim()?text.trim().split(/\s+/).length:0;
 return <section className="ep-answer" dir="ltr" aria-labelledby={blockId+'-prompt'}>
  <p id={blockId+'-prompt'} className="ep-question-text" lang="en">{p.prompt}</p>
  {!!p.choices?.length&&<fieldset className="ep-quick-choices"><legend dir="rtl">{l.optionalChoice}</legend>{p.choices.map((option,i)=><label key={option}><input type="radio" name={blockId+'-choice'} checked={text===option} onChange={()=>edit(option)}/><span lang="en">{option}</span></label>)}</fieldset>}
  <label className="ep-answer-label" dir="rtl" htmlFor={blockId+'-text'}>{l.yourAnswer}</label>
  <textarea ref={textarea} id={blockId+'-text'} dir="ltr" lang="en" value={text} maxLength={p.maxLength||6000} rows={p.longAnswer?7:3} onChange={e=>edit(e.target.value)} placeholder={p.placeholder||'Write your answer here…'}/>
  <div className="ep-answer-actions" dir="rtl"><button type="button" onClick={save} disabled={busy||!text.trim()}>{busy?l.saving:l.save}</button><span role="status">{status==='saved'?l.saved:status==='error'?l.saveError:''}</span>{p.longAnswer&&<span>{l.wordCount}: <bdi>{words}</bdi> / <bdi>100–120</bdi></span>}</div>
  <small className="ep-answer-note" dir="rtl">{saved.grading==='human'&&text===saved.text?saved.feedback:l.ungraded}</small>
 </section>;
}

export function EnglishMatchingAnswer({blockId,props:p,initialAnswer}){
 const {lessonId}=useParams(),l=p.labels,required=p.requiredMatches||p.pairs.length;
 const [matched,setMatched]=useState(initialAnswer?.answer_json?.matched||{}),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState(''),[correct,setCorrect]=useState(!!initialAnswer?.is_correct);
 const count=Object.keys(matched).length;
 const order=p.rightOrder||p.pairs.map((_,i)=>i);
 async function check(){if(busy||count<required)return;setBusy(true);try{
  const state=await schoolApi.lessonActivity(lessonId);
  const result=await schoolApi.saveLessonTask(lessonId,'answer:'+blockId,{revision:state.revision,answer:{matched}});
  const ok=result.feedback?.is_correct===true;setCorrect(ok);setFeedback(ok?l.matchCorrect:l.matchRetry);
  window.dispatchEvent(new CustomEvent('school:activity-refresh'));
 }catch{setFeedback(l.saveError)}finally{setBusy(false)}}
 return <section className="ep-answer ep-matching" dir="ltr" aria-labelledby={blockId+'-prompt'}>
  <p id={blockId+'-prompt'} className="ep-question-text">{p.title}</p>
  <p className="ep-answer-note" dir="rtl">{l.matchInstructions} <bdi>{required}</bdi> {l.pairsLabel}</p>
  <div className="ep-match-head"><strong>List A</strong><strong>List B</strong></div>
  <div className="ep-match-list">{p.pairs.map((pair,i)=><div className="ep-match-row" key={pair.left}><label htmlFor={blockId+'-'+i}>{pair.left}</label><select id={blockId+'-'+i} value={matched[i]??''} disabled={correct||busy} onChange={e=>{const v=e.target.value;setMatched(old=>{const next={...old};if(v==='')delete next[i];else next[i]=Number(v);return next});setFeedback('')}}><option value="">{l.choose}</option>{order.map(j=><option key={j} value={j}>{p.pairs[j].right}</option>)}</select></div>)}</div>
  <div className="ep-answer-actions" dir="rtl"><button type="button" disabled={busy||correct||count<required} onClick={check}>{busy?l.saving:l.check}</button><span>{l.selected}: <bdi dir="ltr">{count} / {p.pairs.length}</bdi></span><span role="status" className={correct?'ep-match-correct':''}>{feedback||(correct?l.matchCorrect:'')}</span></div>
 </section>;
}
