import {useEffect,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import api from '../../api/client';
import {useLocale} from '../../contexts/LocaleContext';
import {contributionText} from '../../i18n/contributions';
const key=()=>crypto.randomUUID().replace(/-/g,'');
const input='w-full rounded-xl border border-line bg-surface px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-pine/40';
const button='rounded-xl bg-pine px-4 py-2 font-bold text-white disabled:opacity-50';
function Replies({report,t}){
 const [messages,setMessages]=useState([]),[text,setText]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=()=>api.get('/support/contributions/'+report.id+'/messages').then(r=>setMessages(r.data)).catch(()=>setError(t.loadError));
 useEffect(()=>{load()},[report.id]);
 const send=async()=>{setBusy(true);setError('');try{await api.post('/support/contributions/'+report.id+'/replies',{body:text});setText('');await load()}catch(e){setError(e.response?.data?.error||t.loadError)}finally{setBusy(false)}};
 return <div className="mt-3 space-y-3 text-sm">
  <p className="whitespace-pre-wrap">{report.description}</p>
  <p className="whitespace-pre-wrap"><strong>{t.proposal}: </strong>{report.proposal}</p>
  {report.evidence&&<p className="whitespace-pre-wrap break-words"><strong>{t.evidence}: </strong>{report.evidence}</p>}
  {messages.map(m=><div key={m.id} className="rounded-xl bg-raised p-3"><strong>{m.from_learner?t.you:t.team}</strong><p className="whitespace-pre-wrap">{m.body}</p></div>)}
  {error&&<p role="alert" className="text-rose-700">{error}</p>}
  <label className="block">{t.reply}<textarea className={input} value={text} maxLength={4000} rows={3} placeholder={t.replyPlaceholder} onChange={e=>setText(e.target.value)}/></label>
  <button type="button" onClick={send} disabled={busy||!text.trim()} className={button}>{busy?t.sending:t.reply}</button>
 </div>;
}
export default function SupportContributions(){
 const {lang}=useLocale(),t=contributionText(lang),ar=lang==='ar';const [params]=useSearchParams();
 const [ctx,setCtx]=useState(null),[reports,setReports]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
 const [form,setForm]=useState(()=>({client_key:key(),kind:params.get('lesson')?'content_error':'idea',title:'',description:'',proposal:'',evidence:'',book_key:'',lesson_id:'',book_reference:'',page_reference:''}));
 const [open,setOpen]=useState(Number(params.get('report'))||null);
 const [expanded,setExpanded]=useState(params.get('tab')==='contributions'||!!params.get('lesson')||!!params.get('report'));
 const pick=o=>ar?o?.title_ar||o?.title_en:o?.title_en||o?.title_ar;
 const load=async()=>{setError('');try{const [c,r]=await Promise.all([api.get('/support/contributions/context'),api.get('/support/contributions/mine')]);setCtx(c.data);setReports(r.data);const lesson=params.get('lesson');if(lesson){const book=c.data.books.find(b=>b.lessons.some(l=>l.id===lesson));if(book)setForm(f=>({...f,kind:'content_error',book_key:book.key,lesson_id:lesson,book_reference:pick(book)||''}))}}catch(e){setError(e.response?.data?.error||t.loadError)}};
 useEffect(()=>{load()},[]);
 const set=(k,v)=>{setForm(f=>({...f,[k]:v}));setSuccess('')};
 const book=ctx?.books.find(b=>b.key===form.book_key);
 const submit=async e=>{e.preventDefault();setBusy(true);setError('');setSuccess('');try{await api.post('/support/contributions',{...form,lang});setSuccess(t.sent);setForm(f=>({...f,client_key:key(),title:'',description:'',proposal:'',evidence:'',page_reference:''}));const r=await api.get('/support/contributions/mine');setReports(r.data)}catch(e){setError(e.response?.data?.error||t.loadError)}finally{setBusy(false)}};
 return <section id="contributions" dir={ar?'rtl':'ltr'} className="mb-7 rounded-3xl border border-line bg-surface p-4 text-ink sm:p-6">
  <h2 className="text-xl font-extrabold">🎁 {t.title}</h2><p className="mt-2 text-sm leading-7">{t.intro}</p>
  <p className="mt-2 rounded-xl bg-raised p-3 text-xs leading-6">{t.rules}</p>
  {error&&<div role="alert" className="mt-3 text-sm text-rose-700">{error} {!ctx&&<button onClick={load} className="underline">{t.retry}</button>}</div>}
  {success&&<p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-emerald-900">{success}</p>}
  <button type="button" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded} className="mt-3 font-bold underline">{expanded?t.cancel:t.newReport}</button>
  {expanded&&ctx&&<form onSubmit={submit} className="mt-5 grid gap-4 text-sm">
   <label>{t.kind}<select className={input} value={form.kind} onChange={e=>set('kind',e.target.value)}>{['content_error','app_problem','idea'].map(k=><option key={k} value={k}>{t[k]}</option>)}</select></label>
   {form.kind==='content_error'&&<>
    <p className="rounded-xl bg-raised p-3"><strong>{t.grade}: </strong>{book?.grade_ar?(ar?book.grade_ar:book.grade_en):ctx.student?(ar?ctx.student.grade_ar:ctx.student.grade_en)+(ctx.student.branch_id?' · '+(ar?ctx.student.branch_ar:ctx.student.branch_en):''):t.noGrade}</p>
    {!ctx.books.length&&<p>{t.noBooks}</p>}
    <label>{t.book}<select className={input} required value={form.book_key} onChange={e=>setForm(f=>({...f,book_key:e.target.value,lesson_id:'',book_reference:pick(ctx.books.find(b=>b.key===e.target.value))||''}))}><option value="">{t.chooseBook}</option>{ctx.books.map(b=><option value={b.key} key={b.key}>{pick(b)}</option>)}</select></label>
    <label>{t.lesson}<select className={input} required value={form.lesson_id} onChange={e=>set('lesson_id',e.target.value)}><option value="">{t.chooseLesson}</option>{book?.lessons.map(l=><option value={l.id} key={l.id}>{pick(l)}</option>)}</select></label>
    <label>{t.bookReference}<input className={input} required maxLength={300} value={form.book_reference} onChange={e=>set('book_reference',e.target.value)}/></label>
    <label>{t.pageReference}<input className={input} required maxLength={180} value={form.page_reference} onChange={e=>set('page_reference',e.target.value)}/></label>
   </>}
   <label>{t.reportTitle}<input className={input} required maxLength={180} value={form.title} onChange={e=>set('title',e.target.value)}/></label>
   <label>{t.description}<textarea className={input} required minLength={20} maxLength={6000} rows={4} value={form.description} onChange={e=>set('description',e.target.value)}/><span className="text-xs text-slate">{t.descriptionHelp}</span></label>
   <label>{t.proposal}<textarea className={input} required maxLength={4000} rows={3} value={form.proposal} onChange={e=>set('proposal',e.target.value)}/></label>
   <label>{t.evidence}<textarea className={input} required={form.kind==='content_error'} maxLength={4000} rows={3} value={form.evidence} onChange={e=>set('evidence',e.target.value)}/><span className="text-xs text-slate">{t.evidenceHelp}</span></label>
   <button className={button} disabled={busy||form.kind==='content_error'&&!book} type="submit">{busy?t.sending:t.submit}</button>
  </form>}
  <h3 className="mt-7 font-bold">{t.myReports}</h3>
  {ctx&&!reports.length&&<p className="mt-2 text-sm text-slate">{t.empty}</p>}
  <div className="mt-3 space-y-3">{reports.map(r=><article key={r.id} className="rounded-2xl border border-line p-3 text-sm">
   <div className="flex flex-wrap justify-between gap-2"><strong>#{r.id} · {r.title}</strong><span className="rounded-full bg-raised px-3 py-1">{t[r.status]}</span></div>
   {r.review_note&&<p className="mt-2 whitespace-pre-wrap"><strong>{t.team}: </strong>{r.review_note}</p>}
   {r.duplicate_of&&<p>{t.original}: #{r.duplicate_of}</p>}
   {r.status==='rewarded'&&<p className="mt-2 text-pine">🎁 {t.gift} — {t.pendingGift}</p>}
   <button className="mt-3 font-bold underline" type="button" onClick={()=>setOpen(open===r.id?null:r.id)} aria-expanded={open===r.id}>{t.details}</button>
   {open===r.id&&<Replies report={r} t={t}/>}
  </article>)}</div>
 </section>;
}
