import { useEffect, useState } from 'react';
import { CheckCircle2, Copy, MessageCircle, Wallet } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

const T = {
  en: {
    title: 'Pay with an Iraqi wallet, bank or WhatsApp', pick: 'Choose how to pay', none: 'No other payment methods are open yet.',
    amount: 'Amount to send', account: 'Send to', holder: 'Account name', ref: 'Transfer number or sender name',
    refHint: 'Enter it after you have sent the money', send: 'I have paid, send for review',
    sent: 'Thank you! We will check your payment and activate it soon.',
    wa: 'Open WhatsApp with my order', talk: 'Talk to us on WhatsApp', failed: 'Something went wrong. Please try again.',
    back: 'Choose another method', refCode: 'Your payment code', copy: 'Copy',
  },
  ar: {
    title: 'ادفع عبر محفظة عراقية أو بنك أو واتساب', pick: 'اختر طريقة الدفع', none: 'لا توجد طرق دفع أخرى متاحة حاليًا.',
    amount: 'المبلغ المطلوب إرساله', account: 'أرسل إلى', holder: 'اسم صاحب الحساب', ref: 'رقم الحوالة أو اسم المرسل',
    refHint: 'اكتبه بعد إرسال المبلغ', send: 'دفعت، أرسل للمراجعة',
    sent: 'شكرًا لك! سنراجع الدفع ونفعّل طلبك قريبًا.',
    wa: 'افتح واتساب مع تفاصيل طلبي', talk: 'تحدث معنا على واتساب', failed: 'حدث خطأ. حاول مرة أخرى.',
    back: 'اختر طريقة أخرى', refCode: 'رمز الدفع الخاص بك', copy: 'نسخ',
  },
};

/** item is {plan_code} | {course_id} | {book_id, coupon_code?} | {bundle_id, coupon_code?}. */
export default function ManualPay({ item }) {
  const { lang } = useLocale();
  const ar = lang === 'ar';
  const tx = T[ar ? 'ar' : 'en'];
  const [methods, setMethods] = useState(null);
  const [contact, setContact] = useState(null);
  const [open, setOpen] = useState(false);
  const [pay, setPay] = useState(null);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || methods !== null) return;
    let active = true;
    api.get('/payment-methods').then((r) => {
      if (active) setMethods(Array.isArray(r.data) ? r.data : []);
    }).catch(() => { if (active) setMethods([]); });
    api.get('/payment-methods/contact').then((r) => {
      if (active) setContact(r.data);
    }).catch(() => {});
    return () => { active = false; };
  }, [open, methods]);

  const start = async (method) => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/payment-methods/start', { ...item, method_code: method.code });
      setPay(data);
    } catch (e) {
      setError(e.response?.data?.error || tx.failed);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (busy || ref.trim().length < 3 || !pay) return;
    setBusy(true); setError('');
    try {
      await api.post(`/payment-methods/${encodeURIComponent(pay.payment_id)}/reference`, { reference: ref.trim() });
      setDone(true);
    } catch (e) {
      setError(e.response?.data?.error || tx.failed);
    } finally {
      setBusy(false);
    }
  };

  const pick = (method) => (ar && method.name_ar) || method.name_en || method.code || '';
  const instr = (method) => (ar && method.instructions_ar) || method.instructions_en || '';
  const contactNumber = String(contact?.number || '').replace(/[^\d]/g, '');
  const whatsappURL = typeof pay?.whatsapp_url === 'string' && /^https:\/\//i.test(pay.whatsapp_url) ? pay.whatsapp_url : null;

  if (!open) return (
    <button type="button" className="pro-btn-ghost" onClick={() => setOpen(true)}>
      <Wallet size={18} aria-hidden="true" />{tx.title}
    </button>
  );

  return (
    <div className="pro-panel space-y-3">
      <h3 className="font-extrabold">{tx.title}</h3>
      {done ? <div className="pro-notice flex items-start gap-2" role="status">
        <CheckCircle2 size={20} className="shrink-0" aria-hidden="true" />{tx.sent}
      </div> : !pay ? <>
        <p className="text-sm text-slate">{tx.pick}</p>
        {methods === null ? <div className="flex justify-center p-2" role="status"><span className="pro-spin" aria-label="Loading" /></div>
          : methods.length === 0 ? <p className="text-sm text-slate">{tx.none}</p>
          : <div className="space-y-2">
            {methods.map((method) => (
              <button type="button" key={method.code} disabled={busy} onClick={() => start(method)}
                className="pro-method">
                {method.kind === 'whatsapp' ? <MessageCircle size={18} aria-hidden="true" /> : <Wallet size={18} aria-hidden="true" />}
                <span>{pick(method)}</span>
              </button>
            ))}
          </div>}
      </> : <div className="space-y-3">
        <div className="pro-amount">
          <div className="text-xs font-semibold text-slate">{tx.amount}</div>
          <div className="mt-1 text-2xl font-black"><bdi>{Number(pay.amount).toLocaleString(ar ? 'ar-IQ' : 'en-US')} {pay.currency}</bdi></div>
        </div>
        {pay.method?.account_number && <div>
          <p className="text-xs text-slate">{tx.account} · {pick(pay.method)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <bdi className="min-w-0 break-all text-lg font-extrabold">{pay.method.account_number}</bdi>
            <button type="button" onClick={() => navigator.clipboard?.writeText(String(pay.method.account_number))}
              className="flex items-center gap-1 text-xs font-extrabold underline"><Copy size={14} aria-hidden="true" />{tx.copy}</button>
          </div>
          {pay.method.account_name && <p className="mt-1 text-sm text-slate">{tx.holder}: {pay.method.account_name}</p>}
        </div>}
        {instr(pay.method || {}) && <p className="whitespace-pre-line text-sm leading-relaxed">{instr(pay.method)}</p>}
        <p className="break-all text-xs text-slate">{tx.refCode}: <bdi className="font-mono font-bold">{pay.payment_id}</bdi></p>
        {whatsappURL && <a className="pro-wa" href={whatsappURL} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={19} aria-hidden="true" />{tx.wa}</a>}
        {pay.method?.kind !== 'whatsapp' && <>
          <label className="block space-y-2 text-sm font-extrabold" htmlFor={`pro-ref-${item.plan_code || 'payment'}`}>
            <span>{tx.ref}</span>
            <input id={`pro-ref-${item.plan_code || 'payment'}`} className="pro-input" value={ref}
              onChange={(event) => setRef(event.target.value)} placeholder={tx.refHint} />
          </label>
          <button type="button" onClick={submit} disabled={busy || ref.trim().length < 3} className="pro-btn">
            {busy ? <span className="pro-spin" aria-hidden="true" /> : <CheckCircle2 size={19} aria-hidden="true" />}
            {tx.send}
          </button>
        </>}
        <button type="button" className="text-sm font-bold underline" onClick={() => { setPay(null); setRef(''); }}>{tx.back}</button>
      </div>}
      {error && <p className="pro-error" role="alert">{error}</p>}
      {contactNumber && <a href={`https://wa.me/${contactNumber}`} target="_blank" rel="noopener noreferrer"
        className="flex items-center gap-2 text-sm font-bold text-pine underline">
        <MessageCircle size={17} aria-hidden="true" />{tx.talk}
      </a>}
    </div>
  );
}
