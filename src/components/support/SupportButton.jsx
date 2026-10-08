import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LifeBuoy, MessageCircle, Mail, X } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

const T = {
  en: {
    title: 'Need help?', sub: 'Talk to the Erydu team.', chat: 'Chat with support', email: 'Email us', wa: 'WhatsApp',
    hours: 'Hours', failed: 'Could not open the chat. Please try again.', open: 'Support', close: 'Close',
  },
  ar: {
    title: 'تحتاج مساعدة؟', sub: 'تحدث مع فريق إيريدو.', chat: 'الدردشة مع الدعم', email: 'راسلنا بالبريد', wa: 'واتساب',
    hours: 'أوقات العمل', failed: 'تعذّر فتح الدردشة. حاول مرة أخرى.', open: 'الدعم', close: 'إغلاق',
  },
};

let infoCache = null;
const OPEN_EVENT = 'erydu:open-support';

/** Opens the support panel from anywhere (the side menu "Support" item). */
export function openSupport() { window.dispatchEvent(new Event(OPEN_EVENT)); }

/** Support settings from the server (cached); `enabled` is false until the owner turns Support on. */
export function useSupportInfo() {
  const [info, setInfo] = useState(infoCache);
  useEffect(() => {
    if (infoCache) return;
    api.get('/support/info').then((r) => { infoCache = r.data; setInfo(r.data); }).catch(() => {});
  }, []);
  return info;
}

/** Floating Support button on every page: chat with the team (existing chat), email, WhatsApp. Hidden until the owner turns it on. */
export default function SupportButton() {
  const { lang } = useLocale();
  const tx = T[lang === 'ar' ? 'ar' : 'en'];
  const nav = useNavigate();
  const loc = useLocation();
  const info = useSupportInfo();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  if (!info || !info.enabled || !open) return null;
  // The chat has its own message box at the bottom: stay out of the way there.
  if (loc.pathname.startsWith('/chat') || loc.pathname.startsWith('/lesson')) return null;

  const startChat = async () => {
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/support/open', { lang });
      setOpen(false);
      nav(`/chat/${data.conversation_id}`);
    } catch (e) { setError(e.response?.data?.error || tx.failed); }
    finally { setBusy(false); }
  };

  const hours = lang === 'ar' ? info.hours_ar || info.hours_en : info.hours_en || info.hours_ar;

  return (
    <div className="fixed inset-x-4 bottom-24 z-[60] md:inset-x-auto md:bottom-6 md:start-20">
      {open && (
        <div className="mb-3 w-full max-w-sm md:w-80 rounded-2xl border border-line bg-white p-4 shadow-xl" role="dialog" aria-label={tx.title}>
          <div className="flex items-start justify-between">
            <div><div className="font-extrabold text-ink">{tx.title}</div><div className="text-sm text-slate">{tx.sub}</div></div>
            <button onClick={() => setOpen(false)} aria-label={tx.close} className="p-1 text-slate"><X size={18} /></button>
          </div>
          <div className="mt-3 grid gap-2">
            {info.chat_enabled && (
              <button onClick={startChat} disabled={busy}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-black font-extrabold text-white disabled:opacity-50">
                <MessageCircle size={18} /> {tx.chat}
              </button>
            )}
            {info.whatsapp_number && (
              <a href={`https://wa.me/${info.whatsapp_number}`} target="_blank" rel="noreferrer"
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 font-extrabold text-white">
                <MessageCircle size={18} /> {tx.wa}
              </a>
            )}
            {info.email && (
              <a href={`mailto:${info.email}`} className="flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-line font-extrabold text-ink">
                <Mail size={18} /> {tx.email}
              </a>
            )}
          </div>
          {hours && <div className="mt-3 text-xs text-slate">{tx.hours}: {hours}</div>}
          {error && <div className="mt-2 text-sm font-bold text-rose-700" role="alert">{error}</div>}
        </div>
      )}
    </div>
  );
}
