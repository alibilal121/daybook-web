import {useMemo,useRef,useState} from 'react';
import {useLocale} from '../../../contexts/LocaleContext';
import {bookQuestionText} from '../../../i18n/adventureBookQuestions';
import {adventureApi} from '../../../api/adventure';
function mix(items){return items.map((x,i)=>({x,key:Math.sin((i+1)*173.1)*9999%1})).sort((a,b)=>a.key-b.key).map(v=>v.x)}
export default function BookQuestionChallenge({props,onAnswer}){
 const {lang}=useLocale(),t=bookQuestionText(lang),ar=lang==='ar';
 const math=!!props.bookTasks?.length;
 const questions=math?props.bookTasks:props.bookPairs||[];
 const [index,setIndex]=useState(0),[picked,setPicked]=useState(null),[input,setInput]=useState(''),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const scores=useRef([]),finished=useRef(false),checking=useRef(false);
 const question=questions[index];
 const options=useMemo(()=>{if(math||!question)return [];const other=questions.filter(q=>q.answer!==question.answer);return mix([question,...other.slice(0,3)])},[index,questions,math]);
 const answer=async candidate=>{
  if(result||checking.current||finished.current)return;checking.current=true;setBusy(true);setError('');
  try{
   const response=await adventureApi.checkBookAnswer(props.lessonId,props.selectedBook,{question_id:question.id,answer:math?{text:input}:{answer_id:candidate.id}});
   setPicked(candidate?.id||null);scores.current[index]=response.isCorrect;setResult(response);
  }catch(e){setError(e.response?.data?.error||t.failed)}finally{checking.current=false;setBusy(false)}
 };
 const next=()=>{
  if(!result||finished.current)return;
  if(index+1>=questions.length){finished.current=true;const correctCount=scores.current.filter(Boolean).length;onAnswer({correct:correctCount/questions.length>=.7,correctCount,total:questions.length});return}
  setIndex(i=>i+1);setResult(null);setPicked(null);setInput('');setError('');
 };
 if(!question)return null;
 return <section dir={ar?'rtl':'ltr'} className="rounded-2xl border border-line bg-surface p-4 text-ink shadow-sm sm:p-6">
  <p className="text-xs text-slate">{t.progress} {index+1} {t.of} {questions.length}</p>
  <h2 className="mt-3 whitespace-pre-wrap text-lg font-bold leading-8" dir="auto">{question.question}</h2>
  <p className="mt-2 text-xs text-slate">{math?t.math:t.match}</p>
  {!!question.source?.pages?.length&&<p className="mt-2 text-xs text-slate">{t.source} · {t.page} {question.source.pages.join('، ')}</p>}
  {math?<form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();answer(null)}}>
   <label className="block text-sm">{t.answer}<input required maxLength={80} dir="ltr" className="mt-2 w-full rounded-xl border border-line bg-surface p-3 text-ink" value={input} onChange={e=>setInput(e.target.value)} disabled={busy||!!result}/></label>
   {!result&&<button disabled={busy||!input.trim()} className="rounded-xl bg-pine px-4 py-3 font-bold text-white disabled:opacity-50">{t.check}</button>}
  </form>:<div className="mt-4 space-y-3">{options.map(option=><button type="button" key={option.id} onClick={()=>answer(option)} disabled={busy||!!result} aria-pressed={picked===option.id} className={'block w-full rounded-xl border p-4 text-start text-sm leading-7 disabled:opacity-80 '+(picked===option.id?'border-pine bg-raised':'border-line bg-surface hover:bg-raised')}>
   <span dir="auto" className="block max-h-52 overflow-auto whitespace-pre-wrap">{option.answer}</span>
  </button>)}</div>}
  {error&&<p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
  {result&&<div role="status" className="mt-4 space-y-3"><p className={'font-bold '+(result.isCorrect?'text-emerald-700':'text-rose-700')}>{result.isCorrect?t.correct:t.wrong}</p>
   {!result.isCorrect&&result.answer&&<p dir="auto" className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-raised p-3 text-sm leading-7">{result.answer}</p>}
   <button type="button" onClick={next} className="w-full rounded-xl bg-pine px-4 py-3 font-bold text-white">{index+1<questions.length?t.next:t.finish}</button>
  </div>}
 </section>;
}
