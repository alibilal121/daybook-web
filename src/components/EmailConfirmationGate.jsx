import { createContext, useContext, useEffect, useRef, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { useLocale } from '../contexts/LocaleContext';
// The shell's server-verified gate also covers nested protected pages.
// Share only this mounted session's result, never a localStorage assertion.
const VerifiedEmailContext = createContext(null);
export default function EmailConfirmationGate({children}) {
  const {token}=useAuth();
  const verifiedSession=useContext(VerifiedEmailContext);
  if(token && verifiedSession===token)return children;
  return <EmailStatusCheck key={token || 'signed-out'}>{children}</EmailStatusCheck>;
}
function EmailStatusCheck({children}) {
  const {user,token,logout}=useAuth(),{lang,t}=useLocale();
  const [status,setStatus]=useState('loading'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const tr=(a,b)=>lang==='ar'?a:b;
  const requestVersion=useRef(0);
  const emailState=data=>data?.verified===true?'verified':data?.verified===false?'pending':'error';
  async function check() {
    const version=++requestVersion.current;
    setBusy(true);
    try { const r=await api.get('/users/me/email-status');if(version===requestVersion.current)setStatus(emailState(r.data)); }
    catch { if(version===requestVersion.current)setStatus('error'); }
    finally { if(version===requestVersion.current)setBusy(false); }
  }
  useEffect(()=>{
    let active=true;
    setStatus('loading');setMessage('');
    const load=async()=>{
      const version=++requestVersion.current;
      try { const r=await api.get('/users/me/email-status');if(active&&version===requestVersion.current)setStatus(emailState(r.data)); }
      catch { if(active&&version===requestVersion.current)setStatus('error'); }
      finally { if(active&&version===requestVersion.current)setBusy(false); }
    };
    load(); const focus=()=>{if(document.visibilityState==='visible')load()};
    window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);
    return()=>{active=false;++requestVersion.current;window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)};
  },[token]);
  async function resend() {
    const version=++requestVersion.current;
    setBusy(true);setMessage('');
    try {const r=await api.post('/users/resend-verification');
      if(version!==requestVersion.current)return;
      if(r.data?.verified===true){setStatus('verified');return;}
      setMessage(r.data?.sent?tr('أرسلنا رابط التأكيد. راجع بريدك ومجلد الرسائل غير المرغوب فيها.','Confirmation sent. Check your inbox and spam folder.'):r.data?.too_soon?tr('انتظر دقيقتين قبل إعادة الإرسال.','Wait two minutes before resending.'):tr('تعذر الإرسال حاليًا. حاول مجددًا.','Could not send the email. Please retry.'));
    } catch {if(version===requestVersion.current)setMessage(tr('تعذر الإرسال حاليًا. حاول مجددًا.','Could not send the email. Please retry.'))}
    finally {if(version===requestVersion.current)setBusy(false);}
  }
  if(status==='verified')return <VerifiedEmailContext.Provider value={token}>{children}</VerifiedEmailContext.Provider>;
  // Do not describe an account as unverified before the server has responded.
  // Verify silently; the destination page owns its loading placeholder.
  if(status==='loading')return null;
  return <main className="min-h-screen flex items-center justify-center bg-paper px-5 py-10 text-ink" dir={lang==='ar'?'rtl':'ltr'}>
    <section className="w-full max-w-md rounded-2xl border border-line bg-surface p-7">
      <p className="text-sm font-bold text-slate">{tr('اريدو','Erydu')}</p>
      <h1 className="mt-3 text-2xl font-bold">{status==='error'?tr('تعذّر التحقق من البريد','Could not verify email status'):tr('أكّد بريدك الإلكتروني','Confirm your email')}</h1>
      <p className="mt-4 text-sm leading-7">{status==='loading'?tr('جارٍ التحقق…','Checking…'):status==='error'?tr('تعذر التحقق من حالة البريد. تحقق من اتصالك ثم حاول مجددًا.','Could not check email status. Check your connection and retry.'):tr('أكّد عنوان بريدك قبل الدخول إلى حسابك. افتح رابط التأكيد الذي وصلك، ثم عد إلى هذه الصفحة.','Confirm your email before entering your account. Open the confirmation link, then return here.')}</p>
      {user?.email&&<p className="mt-3 break-all font-semibold" dir="ltr">{user.email}</p>}
      <p role="status" className="my-4 text-sm text-slate">{message}</p>
      <div className="flex flex-col gap-3">
        <button onClick={check} disabled={busy||status==='loading'} className="rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-50">{tr('تحقّق من التأكيد','Check confirmation')}</button>
        {status==='pending'&&<button onClick={resend} disabled={busy} className="rounded-xl border border-line px-4 py-3 font-semibold disabled:opacity-50">{tr('إعادة إرسال رابط التأكيد','Resend confirmation email')}</button>}
        <button onClick={logout} className="p-2 text-sm underline">{tr('تسجيل الخروج','Sign out')}</button>
      </div>
    </section>
  </main>;
}
