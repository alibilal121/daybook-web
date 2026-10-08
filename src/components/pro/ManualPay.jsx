import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

const T = {
  en: {
    title: 'Pay with an Iraqi wallet, bank or WhatsApp', pick: 'Choose how to pay', none: 'No other payment methods are open yet.',
    amount: 'Amount to send', account: 'Send to', holder: 'Account name', ref: 'Transfer number or sender name',
    refHint: 'Enter it after you have sent the money', send: 'I have paid, send for review', sent: 'Thank you! We will check your payment and activate it soon.',
    wa: 'Open WhatsApp with my order', talk: 'Talk to us on WhatsApp', failed: 'Something went wrong. Please try again.', back: 'Choose another method',
    refCode: 'Your payment code', copy: 'Copy',
  },
  ar: {
    title: 'ادفع عبر محفظة عراقية أو بنك أو واتساب', pick: 'اختر طريقة الدفع', none: 'لا توجد طرق دفع أخرى متاحة حاليًا.',
    amount: 'المبلغ المطلوب إرساله', account: 'أرسل إلى', holder: 'اسم صاحب الحساب', ref: 'رقم الحوالة أو اسم المرسل',
    refHint: 'اكتبه بعد إرسال المبلغ', send: 'دفعت، أرسل للمراجعة', sent: 'شكرًا لك! سنراجع الدفع ونفعّل طلبك قريبًا.',
    wa: 'افتح واتساب مع تفاصيل طلبي', talk: 'تحدث معنا على واتساب', failed: 'حدث خطأ. حاول مرة أخرى.', back: 'اختر طريقة أخرى',
    refCode: 'رمز الدفع الخاص بك', copy: 'نسخ',
  },
};

/** `item` is { plan_code } | { course_id } | { book_id, coupon_code? } | { bundle_id, coupon_code? }. */
export default function ManualPay({ item }) {
  const { lang } = useLocale();
  const tx = T[lang === 'ar' ? 'ar' : 'en'];
  const ar = lang === 'ar';
  const [methods, setMethods] = useState(null);
  const [contact, setContact] = useState(null);
  const [open, setOpen] = useState(false);
  const [pay, setPay] = useState(null);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || methods) return;
    api.get('/payment-methods').then((r) => setMethods(r.data)).catch(() => setMethods([]));
    api.get('/payment-methods/contact').then((r) => setContact(r.data)).catch(() => {});
  }, [open, methods]);

  const start = async (m) => {
    setBusy(true); setError('');
    try { setPay((await api.post('/payment-methods/start', { ...item, method_code: m.code })).data); }
    catch (e) { setError(e.response?.data?.error || tx.failed); }
    finally { setBusy(false); }
  };

  const submit = async () => {
    setBusy(true); setError('');
    try { await api.post(`/payment-methods/${pay.payment_id}/reference`, { reference: ref }); setDone(true); }
    catch (e) { setError(e.response?.data?.error || tx.failed); }
    finally { setBusy(false); }
  };

  const pick = (m) => (ar && m.name_ar) || m.name_en;
  const instr = (m) => (ar && m.instructions_ar) || m.instructions_en;

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="mt-3 w-full h-12 rounded-2xl border-2 border-emerald-300 bg-emerald-50 text-emerald-800 font-extrabold">
        {tx.title}
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-2xl border-2 border-emerald-200 bg-white p-4">
      <div className="font-extrabold text-ink mb-3">{tx.title}</div>

      {done ? (
        <p className="text-emerald-800 font-bold" role="status">{tx.sent}</p>
      ) : !pay ? (
        <>
          <div className="text-sm text-slate mb-2">{tx.pick}</div>
          {methods === null ? <p className="text-slate">…</p> : methods.length === 0 ? <p className="text-slate">{tx.none}</p> : (
            <div className="grid gap-2">
              {methods.map((m) => (
                <button key={m.code} disabled={busy} onClick={() => start(m)}
                  className="h-12 rounded-xl border-2 border-line text-start px-4 font-extrabold text-ink hover:bg-paper disabled:opacity-50 flex items-center gap-2">
                  {m.kind === 'whatsapp' && <MessageCircle size={18} className="text-emerald-600" />}
                  {pick(m)}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
            <div className="text-xs text-slate">{tx.amount}</div>
            <div className="text-2xl font-extrabold text-amber-800"><bdi>{pay.amount.toLocaleString()} {pay.currency}</bdi></div>
          </div>
          {pay.method.account_number && (
            <div>
              <div className="text-xs text-slate">{tx.account} · {pick(pay.method)}</div>
              <div className="flex items-center gap-2">
                <bdi className="text-lg font-extrabold tracking-wide">{pay.method.account_number}</bdi>
                <button onClick={() => navigator.clipboard?.writeText(pay.method.account_number)} className="text-xs font-bold underline">{tx.copy}</button>
              </div>
              {pay.method.account_name && <div className="text-sm text-slate">{tx.holder}: {pay.method.account_name}</div>}
            </div>
          )}
          {instr(pay.method) && <p className="text-sm text-ink whitespace-pre-line">{instr(pay.method)}</p>}
          <div className="text-xs text-slate">{tx.refCode}: <bdi className="font-mono font-bold">{pay.payment_id}</bdi></div>

          {pay.whatsapp_url && (
            <a href={pay.whatsapp_url} target="_blank" rel="noreferrer"
              className="flex items-center justify-center gap-2 h-12 rounded-2xl bg-emerald-600 text-white font-extrabold">
              <MessageCircle size={18} /> {tx.wa}
            </a>
          )}

          {pay.method.kind !== 'whatsapp' && (
            <>
              <label className="block text-sm font-bold">{tx.ref}
                <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={tx.refHint}
                  className="mt-1 w-full px-3 py-3 border-2 border-line rounded-xl" />
              </label>
              <button onClick={submit} disabled={busy || ref.trim().length < 3}
                className="w-full h-12 rounded-2xl bg-amber-500 text-white font-extrabold disabled:opacity-50">{tx.send}</button>
            </>
          )}
          <button onClick={() => { setPay(null); setRef(''); }} className="text-sm font-bold underline">{tx.back}</button>
        </div>
      )}

      {error && <p className="mt-2 text-rose-700 font-bold" role="alert">{error}</p>}
      {contact && (
        <a href={`https://wa.me/${contact.number}`} target="_blank" rel="noreferrer"
          className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 underline">
          <MessageCircle size={16} /> {tx.talk}
        </a>
      )}
    </div>
  );
}
