import { useEffect, useRef, useState } from 'react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
export default function QrLogin({ onApproved }) {
  const { lang }=useLocale();
  const ar=lang!=='en', tr=(a,b)=>ar?a:b;
  const [enabled,setEnabled]=useState(false),[open,setOpen]=useState(false),[request,setRequest]=useState(null),[state,setState]=useState('idle');
  const generation=useRef(0),pollTimer=useRef(null),callback=useRef(onApproved);
  callback.current=onApproved;
  useEffect(()=>{let live=true;api.get('/auth/qr/config').then(r=>{if(live)setEnabled(r.data?.enabled===true)}).catch(()=>{});return()=>{live=false;generation.current++;clearTimeout(pollTimer.current)}},[]);
  async function create() {
    const version=++generation.current;clearTimeout(pollTimer.current);setOpen(true);setState('loading');setRequest(null);
    try {
      const r=await api.post('/auth/qr/create');if(version!==generation.current)return;
      const challenge=r.data;setRequest(challenge);setState('pending');
      const poll=async()=>{
        if(version!==generation.current)return;
        if(Date.now()>=new Date(challenge.expiresAt).getTime()){setState('expired');return;}
        try{
          const response=await api.post('/auth/qr/poll',{id:challenge.id,browserSecret:challenge.browserSecret});
          if(version!==generation.current)return;
          const data=response.data;
          if(data.status==='approved' && data.token){generation.current++;setRequest(null);setState('done');await callback.current?.(data);return;}
          if(['rejected','consumed'].includes(data.status)){setState(data.status==='rejected'?'rejected':'expired');return;}
          setState(data.status);
        }catch(error){
          if(version!==generation.current)return;
          if([400,401,403,410].includes(error.response?.status)){setState('expired');return;}
        }
        pollTimer.current=setTimeout(poll,3000);
      };
      pollTimer.current=setTimeout(poll,1000);
    }catch{if(version===generation.current)setState('error');}
  }
  function close(){generation.current++;clearTimeout(pollTimer.current);setOpen(false);setRequest(null);setState('idle')}
  if(!enabled)return null;
  return <section className="mt-5 text-center" aria-label={tr('الدخول عبر QR','QR sign-in')}>
    {!open?<button type="button" onClick={create} className="w-full rounded-xl border border-line px-4 py-3 font-semibold text-ink hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">{tr('الدخول عبر QR من الهاتف','Sign in with a QR code')}</button>:
      <div className="rounded-2xl border border-line bg-surface p-4">
        <h2 className="font-bold text-ink">{tr('اربط متصفحك بتطبيق اريدو','Link this browser to Erydu')}</h2>
        <p className="mt-2 text-sm text-slate">{tr('من إعدادات تطبيق الهاتف افتح «الأجهزة المرتبطة»، ثم امسح الرمز وطابق رقم التأكيد قبل الموافقة.','In the mobile app, open Settings → Linked devices. Scan this code and match the number before approving.')}</p>
        {request && ['pending','scanned'].includes(state) && <><img className="mx-auto my-4 rounded-xl bg-white" src={request.qrDataUrl} width="240" height="240" alt={tr('رمز دخول اريدو المؤقت','Temporary Erydu sign-in code')}/><div dir="ltr" className="text-2xl font-bold tracking-widest text-ink">{request.confirmationCode}</div></>}
        <p role="status" className="my-3 text-sm text-slate">{state==='loading'?tr('جارٍ تجهيز الرمز…','Preparing code…'):state==='scanned'?tr('تم المسح؛ بانتظار موافقتك على الهاتف.','Scanned; waiting for approval on your phone.'):state==='expired'?tr('انتهت صلاحية الرمز. أنشئ رمزًا جديدًا.','Code expired. Create a new code.'):state==='rejected'?tr('رُفض طلب الدخول.','Sign-in request rejected.'):state==='error'?tr('تعذر تجهيز الرمز. حاول مجددًا.','Could not prepare a code. Try again.'):tr('الرمز صالح لدقيقتين ويُستخدم مرة واحدة.','The code expires in two minutes and can be used once.')}</p>
        <div className="flex flex-wrap justify-center gap-4">{['expired','rejected','error'].includes(state)&&<button type="button" onClick={create} className="font-bold text-ink underline">{tr('رمز جديد','New code')}</button>}<button type="button" onClick={close} className="text-slate underline">{tr('العودة للدخول المعتاد','Back to regular sign-in')}</button></div>
      </div>}
  </section>;
}