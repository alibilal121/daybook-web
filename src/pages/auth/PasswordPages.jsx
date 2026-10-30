import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { passwordError } from '../../lib/auth/passwordPolicy';
import { useLocale } from '../../contexts/LocaleContext';

const T = {
  en: {
    forgotTitle: 'Forgot your password?', forgotSub: 'Enter your email and we will send you a link to choose a new one.',
    email: 'Email', send: 'Send reset link', sent: 'If that email has an account, a reset link is on its way. Check your inbox.',
    back: 'Back to sign in', resetTitle: 'Choose a new password', newPw: 'New password', confirm: 'Repeat the new password',
    save: 'Save password', saved: 'Password changed. Please sign in.', noToken: 'This reset link is missing or has expired. Ask for a new one.',
    mismatch: 'The two passwords do not match.', short: 'Use at least 15 characters.', failed: 'Something went wrong. Please try again.',
    changeTitle: 'Change password', changeSub: 'Enter your current password, then the new one. Other devices will be signed out.',
    current: 'Current password', changed: 'Password changed.', wrong: 'The current password is wrong.', same: 'The new password must be different.',
    noPassword: 'This account signs in with Google or Apple and has no password. Use "Forgot password" to set one.', forgotLink: 'Forgot your current password?',
    invalidLink: 'This link is not valid or has expired.', settings: 'Back to settings',
  },
  ar: {
    forgotTitle: 'نسيت كلمة المرور؟', forgotSub: 'أدخل بريدك الإلكتروني وسنرسل لك رابطًا لاختيار كلمة مرور جديدة.',
    email: 'البريد الإلكتروني', send: 'إرسال رابط الاستعادة', sent: 'إذا كان لهذا البريد حساب فقد أرسلنا إليه رابط الاستعادة. تحقق من بريدك.',
    back: 'العودة لتسجيل الدخول', resetTitle: 'اختر كلمة مرور جديدة', newPw: 'كلمة المرور الجديدة', confirm: 'أعد كتابة كلمة المرور الجديدة',
    save: 'حفظ كلمة المرور', saved: 'تم تغيير كلمة المرور. سجّل الدخول من فضلك.', noToken: 'رابط الاستعادة مفقود أو منتهي. اطلب رابطًا جديدًا.',
    mismatch: 'كلمتا المرور غير متطابقتين.', short: 'استخدم 6 أحرف على الأقل.', failed: 'حدث خطأ. حاول مرة أخرى.',
    changeTitle: 'تغيير كلمة المرور', changeSub: 'أدخل كلمة المرور الحالية ثم الجديدة. سيتم تسجيل الخروج من الأجهزة الأخرى.',
    current: 'كلمة المرور الحالية', changed: 'تم تغيير كلمة المرور.', wrong: 'كلمة المرور الحالية غير صحيحة.', same: 'يجب أن تختلف كلمة المرور الجديدة.',
    noPassword: 'هذا الحساب يسجّل الدخول عبر Google أو Apple وليس له كلمة مرور. استخدم «نسيت كلمة المرور» لإنشاء واحدة.', forgotLink: 'نسيت كلمة المرور الحالية؟',
    invalidLink: 'هذا الرابط غير صالح أو منتهي.', settings: 'العودة إلى الإعدادات',
  },
};
const useT = () => { const { lang } = useLocale(); return T[lang === 'ar' ? 'ar' : 'en']; };

function Shell({ title, sub, children }) {
  return (
    <div className="min-h-screen bg-paper flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <h1 className="text-xl font-extrabold tracking-tight text-ink">{title}</h1>
        {sub && <p className="mt-1 mb-5 text-sm text-slate">{sub}</p>}
        {children}
      </div>
    </div>
  );
}

const input = 'block w-full h-12 rounded-xl border border-line bg-paper px-3 text-ink focus:outline-none focus:ring-2 focus:ring-emerald-600/30';
const button = 'mt-4 h-12 w-full rounded-xl bg-emerald-600 font-bold text-white disabled:opacity-50';

export function ForgotPassword() {
  const tx = useT();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try { await api.post('/auth/forgot', { email: email.trim() }); setDone(true); }
    catch (err) { toast.error(err.response?.data?.error || tx.failed); }
    finally { setBusy(false); }
  };
  return (
    <Shell title={tx.forgotTitle} sub={done ? null : tx.forgotSub}>
      {done ? <p className="text-sm text-ink" role="status">{tx.sent}</p> : (
        <form onSubmit={submit}>
          <label className="text-sm font-bold text-ink">{tx.email}
            <input className={`${input} mt-1`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button className={button} disabled={busy}>{tx.send}</button>
        </form>
      )}
      <Link to="/login" className="mt-4 block text-center text-sm font-bold text-emerald-700 underline">{tx.back}</Link>
    </Shell>
  );
}

export function ResetPassword() {
  const tx = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (passwordError(pw)) return setError(passwordError(pw));
    if (pw !== pw2) return setError(tx.mismatch);
    setBusy(true);
    try {
      await api.post('/auth/reset', { token, password: pw });
      toast.success(tx.saved);
      nav('/login', { replace: true });
    } catch (err) { setError(err.response?.status === 400 ? tx.invalidLink : tx.failed); }
    finally { setBusy(false); }
  };
  if (!token) {
    return (
      <Shell title={tx.resetTitle}>
        <p className="text-sm text-ink">{tx.noToken}</p>
        <Link to="/forgot-password" className="mt-4 block text-center text-sm font-bold text-emerald-700 underline">{tx.forgotTitle}</Link>
      </Shell>
    );
  }
  return (
    <Shell title={tx.resetTitle}>
      <form onSubmit={submit} className="space-y-3">
        <label className="text-sm font-bold text-ink">{tx.newPw}
          <input className={`${input} mt-1`} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        <label className="text-sm font-bold text-ink">{tx.confirm}
          <input className={`${input} mt-1`} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </label>
        {error && <p className="text-sm font-bold text-rose-700" role="alert">{error}</p>}
        <button className={button} disabled={busy}>{tx.save}</button>
      </form>
    </Shell>
  );
}

export function ChangePassword() {
  const tx = useT();
  const nav = useNavigate();
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!cur) return;
    if (passwordError(pw)) return setError(passwordError(pw));
    if (pw !== pw2) return setError(tx.mismatch);
    setBusy(true);
    try {
      const { data } = await api.post('/users/me/change-password', { current_password: cur, new_password: pw });
      // This device stays signed in with the fresh token; other devices are signed out.
      if (data.token) { try { localStorage.setItem('token', data.token); } catch { /* private mode */ } }
      toast.success(tx.changed);
      window.location.assign('/settings');
    } catch (err) {
      const code = err.response?.data?.code;
      setError(code === 'WRONG_PASSWORD' ? tx.wrong : code === 'SAME_PASSWORD' ? tx.same : code === 'WEAK_PASSWORD' ? tx.short
        : code === 'NO_PASSWORD' ? tx.noPassword : tx.failed);
    } finally { setBusy(false); }
  };
  return (
    <Shell title={tx.changeTitle} sub={tx.changeSub}>
      <form onSubmit={submit} className="space-y-3">
        <label className="text-sm font-bold text-ink">{tx.current}
          <input className={`${input} mt-1`} type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />
        </label>
        <label className="text-sm font-bold text-ink">{tx.newPw}
          <input className={`${input} mt-1`} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        <label className="text-sm font-bold text-ink">{tx.confirm}
          <input className={`${input} mt-1`} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </label>
        {error && <p className="text-sm font-bold text-rose-700" role="alert">{error}</p>}
        <button className={button} disabled={busy}>{tx.save}</button>
      </form>
      <Link to="/forgot-password" className="mt-4 block text-center text-sm font-bold text-emerald-700 underline">{tx.forgotLink}</Link>
      <button type="button" onClick={() => nav('/settings')} className="mt-2 block w-full text-center text-sm text-slate">{tx.settings}</button>
    </Shell>
  );
}
