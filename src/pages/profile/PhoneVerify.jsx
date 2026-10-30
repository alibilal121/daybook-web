import { uiText } from "../../lib/uiText.js";
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Phone, ShieldCheck, Loader2, Check } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';

export default function PhoneVerify() {
  const { t, lang } = useLocale();
  const { user, updateUser } = useAuth();
  const [step, setStep] = useState('enter'); // 'enter' | 'verify' | 'done'
  const [phone, setPhone] = useState(user?.phone || '');
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [available, setAvailable] = useState(null);
  useEffect(() => {
    let active = true;
    api.get('/auth/sms/status').then(r => {
      if (active) setAvailable(r.data?.available === true);
    }).catch(() => { if (active) setAvailable(false); });
    return () => { active = false; };
  }, []);

  const sendOtp = async (e) => {
    e?.preventDefault?.();
    if (!phone.trim()) return toast.error(t('auth.enterPhone'));
    setSending(true);
    try {
      const r = await api.post('/auth/sms/send-otp', { phone: phone.trim() });
      if (r.data?.sent !== true) {
        toast.warn(lang === 'ar' ? 'خدمة الرسائل غير متاحة حاليًا.' : 'SMS is currently unavailable.');
        return;
      }
      if (r.data.phone) setPhone(r.data.phone);
      toast.success(t('auth.codeSentSms'));
      setStep('verify');
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to send code');
    } finally {
      setSending(false);
    }
  };

  const verify = async (e) => {
    e?.preventDefault?.();
    if (!code.trim()) return toast.error(t('auth.enterCode'));
    setVerifying(true);
    try {
      const r = await api.post('/auth/sms/verify-otp', {
        phone: phone.trim(),
        code: code.trim(),
        purpose: 'verify',
      });
      if (r.data?.ok && r.data?.linked === true) {
        toast.success(t('auth.phoneVerified'));
        updateUser?.({ phone: r.data.phone, phone_verified: 1 });
        setStep('done');
      } else {
        toast.error(t('auth.verificationFailed'));
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Invalid code');
    } finally {
      setVerifying(false);
    }
  };

  const unlink = async () => {
    if (!confirm(lang === 'ar' ? 'إزالة رقم هاتفك؟' : 'Remove your phone number?')) return;
    try {
      await api.post('/auth/sms/unlink');
      updateUser?.({ phone: null, phone_verified: 0 });
      setPhone('');
      setStep('enter');
      setCode('');
      toast.success(t('auth.phoneRemoved'));
    } catch {
      toast.error(t('auth.failedToRemove'));
    }
  };

  const verified = user?.phone_verified === 1 || user?.phone_verified === true;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link
        to="/settings"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />{uiText("Back to settings")}</Link>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{t('common.phone')}</h1>
        <p className="mt-1 text-sm text-slate">
          {t('auth.verifyPhoneSubtitle')}
        </p>
      </div>

      {/* Status card */}
      <div className="mb-4 rounded-xl border border-line bg-surface p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${verified ? 'bg-emerald-50' : 'bg-raised'}`}>
              <Phone className={`h-5 w-5 ${verified ? 'text-emerald-700' : 'text-slate'}`} strokeWidth={2} />
            </div>
            <div>
              <div className="text-sm font-semibold text-ink">
                {verified ? user?.phone : uiText("No phone linked")}
              </div>
              <div className="mt-0.5 text-xs text-slate">
                {verified ? uiText("Verified") : uiText("Add a number to receive SMS notifications")}
              </div>
            </div>
          </div>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
            verified
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
              : 'bg-raised text-ink ring-line'
          }`}>
            {verified ? uiText("VERIFIED") : uiText("OFF")}
          </span>
        </div>
      </div>

      {/* Verified — show unlink */}
      {verified && (
        <div className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold text-ink">{t('auth.removePhone')}</h2>
          <p className="mt-1 text-xs text-slate">{(lang === 'ar' ? 'سيُزال رقم الهاتف المرتبط. لن يتأثر البريد أو تطبيق المصادقة.' : 'Your linked number will be removed. Email and authenticator access are unaffected.')}</p>
          <button
            onClick={unlink}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-700"
          >{uiText("Remove phone number")}</button>
        </div>
      )}

      {available === false && <p role="status" className="mb-4 rounded-xl border border-line bg-surface p-5 text-sm text-ink">{lang === 'ar' ? 'التحقق بالهاتف اختياري وغير متاح حاليًا. يمكنك متابعة استخدام البريد وGoogle.' : 'Phone verification is optional and currently unavailable. You can continue using email and Google.'}</p>}
      {/* Not verified — flow */}
      {available === true && !verified && step === 'enter' && (
        <form onSubmit={sendOtp} className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold text-ink">{t('auth.addPhoneNumber')}</h2>
          <p className="mt-1 text-xs text-slate">{uiText("We'll send a verification code. Standard rates apply.")}</p>
          <label className="mb-1.5 mt-4 block text-xs font-medium text-ink">{uiText("Phone number")}</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+9647701234567"
            autoComplete="tel"
            className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-mute focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          <button
            type="submit"
            disabled={sending}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            {sending ? <><Loader2 className="h-4 w-4 animate-spin" />{uiText(" Sending…")}</> : uiText("Send code")}
          </button>
        </form>
      )}

      {available === true && !verified && step === 'verify' && (
        <form onSubmit={verify} className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold text-ink">{t('auth.enterVerificationCode')}</h2>
          <p className="mt-1 text-xs text-slate">{uiText("We sent a code to ")}<strong>{phone}</strong>
          </p>
          <label className="mb-1.5 mt-4 block text-xs font-medium text-ink">{t('auto.code')}</label>
          <input
            type="text"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="000000"
            maxLength={8}
            autoFocus
            className="h-12 w-40 rounded-lg border border-line bg-surface px-4 text-center font-mono text-2xl tracking-widest text-ink focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => { setStep('enter'); setCode(''); }}
              className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper"
            >{uiText("Change number")}</button>
            <button
              type="submit"
              disabled={verifying || code.length < 4}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              {verifying ? <><Loader2 className="h-4 w-4 animate-spin" /> {t('auto.verifying')}</> : <><Check className="h-4 w-4" /> {t('auto.verify')}</>}
            </button>
            <button
              type="button"
              onClick={sendOtp}
              disabled={sending}
              className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-slate transition-colors hover:bg-paper disabled:opacity-50"
            >{uiText("Resend")}</button>
          </div>
        </form>
      )}
    </div>
  );
}
