import {useCallback,useEffect,useMemo,useState} from 'react';
import {ExternalLink,LoaderCircle,X} from 'lucide-react';
import api from '../../api/client';
import {useLocale} from '../../contexts/LocaleContext';
import {contributionText} from '../../i18n/contributions';
import './LessonFeedbackUnlock.css';

const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const key=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID().replace(/-/g,''):('erydu'+Date.now()+Math.random().toString(36).slice(2));
const pending=status=>['pending','scoring'].includes(status);

function lessonPath(kind,id){
 const route=kind==='school'?'/school/lessons/':'/lesson/';
 return route+encodeURIComponent(String(id||''));
}

function lessonUrl(lesson){
 const path=lessonPath(lesson?.lesson_kind,lesson?.lesson_id);
 return typeof window==='undefined'?path:window.location.origin+path;
}

export default function LessonFeedbackUnlock({lessonKind,lessonId,lessonTitle,onRetry,compact=false,overlay=false,onClose}){
 const {lang}=useLocale(),ar=lang==='ar',t=contributionText(lang).lessonFeedback;
 const [eligible,setEligible]=useState([]);
 const [enabled,setEnabled]=useState(false),[minimumScore,setMinimumScore]=useState(7);
 const [category,setCategory]=useState('idea'),[idea,setIdea]=useState('');
 const [busy,setBusy]=useState(false),[checking,setChecking]=useState(false);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 const [result,setResult]=useState(null),[mine,setMine]=useState([]),[clientKey,setClientKey]=useState(key());
 const [open,setOpen]=useState(true);

 const load=useCallback(async()=>{
  try{
   const [a,b,c]=await Promise.all([
    api.get('/support/contributions/lesson/eligible'),
    api.get('/support/contributions/lesson/mine'),
    api.get('/support/contributions/lesson/config')
   ]);
   setEligible(a.data?.lessons||[]);
   setMine(b.data?.records||[]);
   setEnabled(!!c.data?.enabled);
   setMinimumScore(Number(c.data?.minimum_score)||7);
  }catch(e){setError(e.response?.data?.error||t.errorMsg);}
  finally{setLoading(false);}
 },[t.errorMsg]);

 useEffect(()=>{load();},[load]);

 const selected=useMemo(()=>{
  if(lessonKind&&lessonId){
   const current=eligible.find(item=>item.lesson_kind===lessonKind&&String(item.lesson_id)===String(lessonId));
   return {
    lesson_kind:lessonKind,
    lesson_id:String(lessonId),
    title:lessonTitle||current?.title||current?.title_ar||current?.title_en||String(lessonId)
   };
  }
  return eligible[0]||null;
 },[eligible,lessonKind,lessonId,lessonTitle]);

 const selectedRecord=useMemo(()=>selected&&mine.find(item=>
  item.lesson_kind===selected.lesson_kind&&String(item.lesson_id)===String(selected.lesson_id)
 ),[mine,selected]);
 const href=selected?lessonUrl(selected):'';

 const checkStatus=useCallback(async id=>{
  const {data}=await api.get('/support/contributions/lesson/status/'+encodeURIComponent(id));
  setResult(data);
  return data;
 },[]);

 useEffect(()=>{
  if(loading||result||!selectedRecord?.id)return undefined;
  let cancelled=false;
  api.get('/support/contributions/lesson/status/'+encodeURIComponent(selectedRecord.id))
   .then(({data})=>{if(!cancelled)setResult(data);})
   .catch(()=>{});
  return()=>{cancelled=true;};
 },[loading,result,selectedRecord?.id]);

 const refreshStatus=async()=>{
  if(!result?.id)return;
  setChecking(true);setError('');
  try{await checkStatus(result.id);}
  catch(e){setError(e.response?.data?.error||t.errorMsg);}
  finally{setChecking(false);}
 };

 const send=async e=>{
  e.preventDefault();
  if(!selected||idea.trim().length<20)return;
  setBusy(true);setChecking(false);setError('');setResult(null);
  try{
   const {data}=await api.post('/support/contributions/lesson',{
    lesson_kind:selected.lesson_kind,
    lesson_id:selected.lesson_id,
    lesson_url:href,
    category,
    observation:idea.trim(),
    suggestion:'',
    client_key:clientKey,
    lang:ar?'ar':'en'
   });
   let value=data;
   setResult(value);
   setClientKey(key());
   const cutoff=Date.now()+300000;
   while(pending(value?.status)&&Date.now()<cutoff){
    await delay(2500);
    try{value=await checkStatus(data.id);}
    catch(_){break;}
   }
   await load();
  }catch(e){
   setError(e.response?.data?.error||t.errorMsg);
  }finally{setBusy(false);setChecking(false);}
 };

 const resultMessage=result?.status==='approved'?(result.credit_ready?t.approved:t.approvedNoCredit):
  result?.status==='manual'?t.manual:
  result?.status==='declined'?t.declined:
  pending(result?.status)?(result.status==='scoring'?t.scoring:t.waiting):'';

 const close=()=>{
  setOpen(false);
  onClose?.();
 };

 if(!enabled)return null;
 if(overlay&&!open){
  if(onClose)return null;
  return <button type="button" onClick={()=>setOpen(true)}
   className="fixed bottom-4 start-4 z-[100] rounded-full bg-emerald-700 px-4 py-3 font-bold text-white shadow-lg">
   {t.reopen}
  </button>;
 }

 const content=<section dir={ar?'rtl':'ltr'} className={'w-full text-start '+(overlay
  ?'max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto rounded-3xl border border-white/70 bg-white/80 p-5 shadow-2xl backdrop-blur-md sm:p-7'
  :'rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 '+(compact?'mt-3':'my-5'))}>
  <header className="flex items-start gap-3">
   <div className="min-w-0 flex-1">
    <h2 id="lesson-feedback-title" className="font-extrabold text-xl text-emerald-950">{t.title}</h2>
    <p className="mt-1 text-sm leading-7 text-slate">{t.intro.replace('{score}',String(minimumScore))}</p>
   </div>
   {overlay&&<button type="button" onClick={close} aria-label={t.close}
    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-slate hover:bg-paper">
    <X aria-hidden="true" className="h-5 w-5"/>
   </button>}
  </header>

  {loading?<p className="mt-4 text-sm text-slate">{t.loading}</p>:!selected?
   <p className="mt-4 rounded-xl bg-white/80 p-4 text-sm text-slate">{t.noLesson}</p>:
   <>
    <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
     <p className="text-xs font-bold uppercase tracking-wide text-emerald-900">{t.lesson}</p>
     <p className="mt-1 font-bold text-ink">{selected.title||selected.lesson_id}</p>
     <a href={href} target="_blank" rel="noreferrer"
      className="mt-2 inline-flex max-w-full items-start gap-2 text-sm font-medium text-emerald-800 underline decoration-emerald-400 underline-offset-2">
      <ExternalLink aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0"/>
      <bdi dir="ltr" className="break-all">{href}</bdi>
     </a>
    </div>

    {!result&&<form className="mt-4 space-y-4" onSubmit={send}>
     <p className="text-xs leading-6 text-slate">{t.hint} {t.privacy}</p>
     <div className="flex flex-wrap gap-4 text-sm font-semibold text-ink">
      <label className="inline-flex items-center gap-2">
       <input type="radio" name="lesson-feedback-category" checked={category==='idea'} onChange={()=>setCategory('idea')}/>
       {t.idea}
      </label>
      <label className="inline-flex items-center gap-2">
       <input type="radio" name="lesson-feedback-category" checked={category==='error'} onChange={()=>setCategory('error')}/>
       {t.error}
      </label>
     </div>
     <label className="block text-sm font-semibold text-ink">{t.prompt}
      <textarea required minLength={20} maxLength={1600} rows={4} value={idea} onChange={e=>setIdea(e.target.value)}
       className="mt-2 w-full rounded-2xl border border-line bg-white p-4 text-ink outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"/>
     </label>
     <button type="submit" disabled={busy||idea.trim().length<20}
      className="w-full rounded-2xl bg-emerald-700 px-5 py-4 font-extrabold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
      {busy?t.sending:t.send}
     </button>
    </form>}

    {result&&<div role="status" aria-live="polite" className="mt-4 space-y-4 rounded-2xl border border-line bg-white p-4 sm:p-5">
     {pending(result.status)&&<>
      <div className="flex items-center gap-2 font-bold text-emerald-900">
       <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin"/>
       {result.status==='scoring'?t.scoring:t.waiting}
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-emerald-100" role="progressbar" aria-label={t.liveProgress}>
       <div className="lesson-feedback-progress-bar h-full rounded-full bg-emerald-600"/>
      </div>
      <p className="text-xs leading-6 text-slate">{t.liveProgress}</p>
     </>}

     {!pending(result.status)&&<p className={'font-bold '+(result.status==='approved'?'text-emerald-800':result.status==='declined'?'text-rose-800':'text-amber-800')}>
      {resultMessage}
     </p>}

     {result.score!=null&&<div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
       <span className="font-bold text-ink">{t.score}</span>
       <span className="font-extrabold tabular-nums text-ink">{result.score}/10</span>
      </div>
      <div className="relative h-3 overflow-visible rounded-full bg-slate-100" role="img"
       aria-label={t.score+' '+result.score+' '+t.outOf+' 10; '+t.threshold+' '+minimumScore}>
       <div className={'h-full rounded-full '+(Number(result.score)>=minimumScore?'bg-emerald-500':'bg-rose-500')}
        style={{width:Math.max(0,Math.min(100,Number(result.score)*10))+'%'}}/>
       <span className="absolute -top-1 h-5 w-0.5 bg-slate-700" style={{left:minimumScore*10+'%'}}/>
      </div>
      <p className="flex items-center justify-between gap-3 text-xs text-slate">
       <span>{t.belowThreshold}</span><span>{t.threshold}: {minimumScore}/10</span><span>{t.qualifies}</span>
      </p>
     </div>}

     {result.reason&&<div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-slate">{t.aiFeedback}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-ink">{result.reason}</p>
     </div>}

     {!pending(result.status)&&['approved','declined'].includes(result.status)&&
      <div className="rounded-xl border border-violet-100 bg-violet-50/70 p-4">
       <p className="text-sm font-bold text-violet-950">
        {result.task_candidate?(result.task_created?t.taskCreated:t.taskCandidate):t.noTask}
       </p>
       {result.task_outline&&<p className="mt-2 text-sm leading-6 text-violet-900">{result.task_outline}</p>}
      </div>}

     {result.credit_ready&&<button type="button" onClick={()=>onRetry?.(true)}
      className="w-full rounded-2xl bg-teal-700 px-5 py-4 font-extrabold text-white hover:bg-teal-800">
      {t.retry}
     </button>}
     {!result.credit_ready&&(pending(result.status)||result.status==='manual')&&
      <button type="button" disabled={checking||busy} onClick={refreshStatus}
       className="rounded-xl border border-line bg-surface px-4 py-3 text-sm font-bold text-ink disabled:opacity-50">
       {checking?t.checking:t.again}
      </button>}
    </div>}
   </>}

  {error&&<div role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
  <p className="mt-4 text-xs leading-6 text-slate">{t.limit}</p>
 </section>;

 return overlay
  ?<div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-[1px]"
    onKeyDown={e=>{if(e.key==='Escape'&&!busy)close();}}>
    <div role="dialog" aria-modal="true" aria-labelledby="lesson-feedback-title" className="w-full max-w-2xl">
     {content}
    </div>
   </div>
  :content;
}