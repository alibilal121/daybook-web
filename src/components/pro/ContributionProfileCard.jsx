import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import api from '../../api/client';
import {useLocale} from '../../contexts/LocaleContext';
// Displays the SAME contribution records as Support; no second student profile database.
export default function ContributionProfileCard(){
 const {lang}=useLocale(),ar=lang==='ar';
 const [rows,setRows]=useState([]),[error,setError]=useState('');
 const load=()=>api.get('/support/contributions/lesson/mine').then(r=>{setRows(r.data?.records||[]);setError('')}).catch(()=>setError(ar?'تعذر تحميل المساهمات':'Could not load contributions'));
 useEffect(()=>{load()},[ar]);
 const approved=rows.filter(r=>r.status==='approved');
 const credits=rows.filter(r=>r.credit_day);
 const text=ar?{title:'مساهماتي في تطوير إريدو',caption:'هذه مساهمات الدروس نفسها الموجودة في الدعم. لا تُعرض بياناتك الشخصية للآخرين.',submitted:'المساهمات',accepted:'أفكار معتمدة',credits:'دروس إضافية',points:'النقاط',score:'التقييم',status:'الحالة',no:'لم ترسل مساهمة في الدروس بعد.',more:'سجل الدعم والمساهمات',reload:'تحديث'}:
 {title:'My Erydu contributions',caption:'The same lesson reports you see in Support. Your personal data stays private.',submitted:'Contributions',accepted:'Approved ideas',credits:'Extra lessons',points:'Points',score:'Score',status:'Status',no:'No lesson contributions yet.',more:'Support and contribution history',reload:'Refresh'};
 return <section dir={ar?'rtl':'ltr'} className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-6 space-y-3">
  <h2 className="text-lg font-extrabold">{text.title}</h2><p className="text-sm text-slate">{text.caption}</p>
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
   {[[text.submitted,rows.length],[text.accepted,approved.length],[text.credits,credits.length],[text.points,approved.reduce((sum,r)=>sum+(Number(r.score)||0),0)]].map(([label,value])=><div key={label} className="rounded-xl bg-raised p-3"><div className="text-xl font-extrabold">{value}</div><p className="text-xs text-slate">{label}</p></div>)}
  </div>
  {error&&<p role="alert" className="text-sm text-rose-700">{error}</p>}
  {!rows.length?<p className="text-sm text-slate">{text.no}</p>:<div className="space-y-2">
   {rows.slice(0,10).map(r=><div key={r.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-line p-3 text-sm">
    <span>{r.lesson_id}</span><span>{text.status}: {r.status}</span><strong>{text.score}: {r.score??'—'}/10</strong>
    {r.reasoning&&<p className="basis-full text-xs text-slate">{r.reasoning}</p>}
   </div>)}
  </div>}
  <div className="flex flex-wrap gap-3 text-sm font-semibold"><Link to="/support?tab=contributions" className="underline text-emerald-700">{text.more}</Link><button type="button" className="underline" onClick={load}>{text.reload}</button></div>
 </section>;
}
