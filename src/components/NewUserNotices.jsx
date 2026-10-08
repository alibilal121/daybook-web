import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MailCheck, Sparkles, X } from 'lucide-react';
import api from '../api/client';
import { useLocale } from '../contexts/LocaleContext';
import { useProStatus } from '../lib/pro';

const T = {
  en: {
    verify: 'Please confirm your email. We sent you a link.', resend: 'Send again', sent: 'Sent. Check your inbox.', wait: 'Please wait a moment before asking again.',
    introTitle: 'Learn more with Erydu Pro', introBody: 'Free learners open a limited number of new lessons each day. Pro removes the limit.',
    see: 'See Pro', later: 'Later', close: 'Close',
  },
  ar: {
    verify: 'يرجى تأكيد بريدك الإلكتروني. أرسلنا لك رابطًا.', resend: 'إعادة الإرسال', sent: 'تم الإرسال. تحقق من بريدك.', wait: 'انتظر قليلًا قبل المحاولة مرة أخرى.',
    introTitle: 'تعلّم أكثر مع إيريدو برو', introBody: 'المتعلّمون المجانيون يفتحون عددًا محدودًا من الدروس الجديدة كل يوم. برو يزيل هذا الحد.',
    see: 'شاهد برو', later: 'لاحقًا', close: 'إغلاق',
  },
};

const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

/** Two gentle notices for new learners: confirm your email, and a one-time Pro introduction. */
export default function NewUserNotices() {
  const { lang } = useLocale();
  const tx = T[lang === 'ar' ? 'ar' : 'en'];
  const loc = useLocation();
  const { data: pro } = useProStatus();
  const [verified, setVerified] = useState(true);
  const [hideVerify, setHideVerify] = useState(false);
  const [msg, setMsg] = useState('');
  const [introSeen, setIntroSeen] = useState(safeGet('erydu_pro_intro') === '1');

  useEffect(() => {
    api.get('/users/me/email-status').then((r) => setVerified(r.data.verified !== false)).catch(() => {});
  }, []);

  const resend = async () => {
    try {
      const { data } = await api.post('/users/resend-verification');
      setMsg(data.too_soon ? tx.wait : tx.sent);
      if (data.verified) setVerified(true);
    } catch { setMsg(tx.wait); }
  };
  const dismissIntro = () => { safeSet('erydu_pro_intro', '1'); setIntroSeen(true); };

  const showVerify = !verified && !hideVerify && !loc.pathname.startsWith('/lesson');
  const limited = pro && !pro.is_pro && pro.daily && !pro.daily.unlimited && pro.daily.limit > 0;
  const showIntro = limited && !introSeen && loc.pathname.startsWith('/learn') && !loc.pathname.startsWith('/lesson');

  if (!showVerify && !showIntro) return null;
  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-50 mx-auto flex max-w-md flex-col gap-2">
      {showVerify && (
        <div className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-white p-3 shadow-lg" role="status">
          <MailCheck size={20} className="mt-0.5 shrink-0 text-emerald-700" />
          <div className="flex-1 text-sm">
            <div className="font-bold text-ink">{tx.verify}</div>
            {msg ? <div className="text-slate">{msg}</div> : <button onClick={resend} className="mt-1 font-extrabold underline">{tx.resend}</button>}
          </div>
          <button onClick={() => setHideVerify(true)} aria-label={tx.close} className="p-1 text-slate"><X size={16} /></button>
        </div>
      )}
      {showIntro && (
        <div className="pointer-events-auto rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 shadow-lg" role="dialog" aria-label={tx.introTitle}>
          <div className="flex items-center gap-2 font-extrabold text-amber-900"><Sparkles size={18} /> {tx.introTitle}</div>
          <p className="mt-1 text-sm text-amber-900/80">{tx.introBody}</p>
          <div className="mt-3 flex gap-2">
            <Link to="/pro" onClick={dismissIntro} className="flex-1 rounded-xl bg-amber-500 py-2 text-center font-extrabold text-white">{tx.see}</Link>
            <button onClick={dismissIntro} className="flex-1 rounded-xl border-2 border-amber-200 py-2 font-extrabold text-amber-900">{tx.later}</button>
          </div>
        </div>
      )}
    </div>
  );
}
