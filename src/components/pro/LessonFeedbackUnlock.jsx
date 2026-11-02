import {useCallback,useEffect,useMemo,useState} from 'react';
import api from '../../api/client';
import {useLocale} from '../../contexts/LocaleContext';
import {contributionText} from '../../i18n/contributions';

// Feedback is reviewed against a score threshold before an extra lesson credit is issued.
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const key=()=>typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID().replace(/-/g,''):('erydu'+Date.now()+Math.random().toString(36).slice(2));
const pending=status=>['pending','scoring'].includes(status);

export default function LessonFeedbackUnlock({lessonKind,lessonId,onRetry,compact=false}){
 const {lang}=useLocale(),ar=lang==='ar',t=contributionText(lang).lessonFeedback;
 const [eligible,setEligible]=useState([]),[chosen,setChosen]=useState('');
 const [enabled,setEnabled]=useState(false),[minimumScore,setMinimumScore]=useState(7);
 const [category,setCategory]=useState('idea'),[idea,setIdea]=useState('');
 const [busy,setBusy]=useState(false),[checking,setChecking]=useState(false);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 const [result,setResult]=useState(null),[mine,setMine]=useState([]),[clientKey,setClientKey]=useState(key());
 const load=useCallback(async()=>{
  try{
   const [a,b,c]=await Promise.all([api.get('/support/contributions/lesson/eligible'),api.get('/support/contributions/lesson/mine'),api.get('/support/contributions/lesson/config')]);
   setEligible(a.data?.lessons||[]);
   setMine(b.data?.records||[]);
   setEnabled(!!c.data?.enabled);
   setMinimumScore(Number(c.data?.minimum_score)||7);
  }catch(e){setError(e.response?.data?.error||t.errorMsg);}
  finally{setLoading(false)}
 },[t.errorMsg]);
 useEffect(()=>{load()},[load]);
 useEffect(()=>{if(lessonKind&&lessonId)setChosen(lessonKind+'|'+lessonId);else if(eligible.length&&!chosen)setChosen(eligible[0].lesson_kind+'|'+eligible[0].lesson_id)},[lessonKind,lessonId,eligible,chosen]);
 const selected=useMemo(()=>eligible.find(l=>l.lesson_kind+'|'+l.lesson_id===chosen),[eligible,chosen]);
 const itemAllowed=!!selected;
 const checkStatus=useCallback(async id=>{
  const {data}=await api.get('/support/contributions/lesson/status/'+id);
  setResult(data);
  return data;
 },[]);
 const refreshStatus=async()=>{
  if(!result?.id)return;
  setChecking(true);setError('');
  try{await checkStatus(result.id);await load();}
  catch(e){setError(e.response?.data?.error||t.errorMsg);}
  finally{setChecking(false);}
 };
 const send=async e=>{
  e.preventDefault();if(!itemAllowed||idea.trim().length<20)return;
  setBusy(true);setChecking(false);setError('');setResult(null);
  try{
   const [kind,id]=chosen.split('|');
   const {data}=await api.post('/support/contributions/lesson',{lesson_kind:kind,lesson_id:id,
    category,observation:idea.trim(),suggestion:'',client_key:clientKey,lang:ar?'ar':'en'});
   let value=data;
   setResult(value);setChecking(true);
   setClientKey(key());
   const cutoff=Date.now()+180000;
   while(pending(value?.status)&&Date.now()<cutoff){
    await delay(3000);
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
  pending(result?.status)?t.pending:'';
 if(!enabled)return null;
 return <section dir={ar?'rtl':'ltr'} className={'rounded-2xl border border-emerald-200 bg-emerald-50/70 text-start p-4 space-y-3 '+(compact?'mt-3':'my-5')}>
  <div><h2 className="font-extrabold text-lg text-emerald-900">{t.title}</h2>
   <p className="mt-1 text-sm text-emerald-900 leading-7">{t.intro.replace('{score}',String(minimumScore))}</p></div>
  <p className="text-xs leading-6 text-slate">{t.hint} {t.privacy}</p>
  {loading?<p className="text-sm">{t.loading}</p>:eligible.length===0?<p className="text-sm text-slate">{t.noLesson}</p>:
   !result&&<form className="space-y-3" onSubmit={send}>
    <label className="block text-sm font-semibold">{t.lesson}
     <select value={chosen} onChange={e=>setChosen(e.target.value)}
       disabled={!!lessonKind&&!!lessonId} className="mt-1 w-full rounded-xl border border-line bg-white text-ink p-3">
       {eligible.map(l=><option key={l.lesson_kind+':'+l.lesson_id} value={l.lesson_kind+'|'+l.lesson_id}>{l.title||l.lesson_id}</option>)}
     </select>
    </label>
    <div className="flex flex-wrap gap-4 text-sm font-semibold">
     <label className="inline-flex items-center gap-2"><input type="radio" name={'category-'+(lessonId||'support')} checked={category==='idea'} onChange={()=>setCategory('idea')}/>{t.idea}</label>
     <label className="inline-flex items-center gap-2"><input type="radio" name={'category-'+(lessonId||'support')} checked={category==='error'} onChange={()=>setCategory('error')}/>{t.error}</label>
    </div>
    <label className="block text-sm font-semibold">{t.prompt}
     <textarea required minLength={20} maxLength={1600} rows={3} value={idea} onChange={e=>setIdea(e.target.value)}
      className="mt-1 w-full rounded-xl border border-line bg-white p-3 text-ink"/>
    </label>
    <button type="submit" disabled={busy||!itemAllowed||idea.trim().length<20}
     className="w-full rounded-xl bg-emerald-700 text-white font-bold p-3 disabled:opacity-50">{busy?(checking?t.checking:t.sending):t.send}</button>
   </form>}
  {error&&<div role="alert" className="text-sm text-rose-800">{error}</div>}
  {result&&<div role="status" className="rounded-xl border border-emerald-200 bg-white p-3 text-sm">
   <p className="font-semibold">{busy&&pending(result.status)?t.checking:resultMessage}</p>
   {result.score!=null&&<p className="mt-1">{t.score}: <strong>{result.score}/10</strong></p>}
   {result.reason&&<p className="mt-1 text-slate">{result.reason}</p>}
   {result.credit_ready&&<button type="button" onClick={()=>onRetry?.(true)} className="mt-3 rounded-xl bg-teal-700 text-white font-semibold px-4 py-2">{t.retry}</button>}
   {!result.credit_ready&&(pending(result.status)||result.status==='manual')&&<button type="button" disabled={checking} onClick={refreshStatus} className="mt-3 rounded-xl border border-line bg-surface text-ink font-semibold px-4 py-2 disabled:opacity-50">{checking?t.checking:t.again}</button>}
  </div>}
  {mine.length>0&&<details className="text-sm"><summary className="cursor-pointer font-semibold">{t.history} ({mine.length})</summary>
   <div className="mt-2 space-y-2">{mine.slice(0,5).map(r=><div key={r.id} className="rounded-lg bg-white p-2">
    <span>{r.lesson_id}</span> · {r.score!=null?r.score+'/10':r.status}
   </div>)}</div>
  </details>}
  <p className="text-xs leading-6 text-slate">{t.limit}</p>
 </section>;
}