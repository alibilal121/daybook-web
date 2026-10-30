import SupportContributions from '../../components/support/SupportContributions';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageCircle, Mail, Phone, Globe, MapPin, Clock, Send, Bot, ChevronDown, Loader2, Send as TelegramIcon,
} from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSupportInfo } from '../../components/support/SupportButton';

const T = {
  en: {
    title: 'Support', chat: 'Chat with our team', chatSub: 'A person replies in the app', wa: 'WhatsApp', email: 'Email', phone: 'Call us',
    telegram: 'Telegram', instagram: 'Instagram', facebook: 'Facebook', website: 'Website', address: 'Address', hours: 'Working hours',
    contact: 'Contact us', faq: 'Common questions', ask: 'Ask the assistant', askSub: 'Quick answers, any time. For anything else, chat with our team.',
    placeholder: 'Type your question…', send: 'Send', hello: 'Hi! How can I help you?', failed: 'Could not open the chat. Please try again.',
    botFailed: 'The assistant is busy. Please try again or chat with our team.', off: 'Support is not available right now.',
  },
  ar: {
    title: 'الدعم', chat: 'الدردشة مع الفريق', chatSub: 'يرد عليك شخص داخل التطبيق', wa: 'واتساب', email: 'البريد الإلكتروني', phone: 'اتصل بنا',
    telegram: 'تيليغرام', instagram: 'إنستغرام', facebook: 'فيسبوك', website: 'الموقع', address: 'العنوان', hours: 'أوقات العمل',
    contact: 'تواصل معنا', faq: 'أسئلة شائعة', ask: 'اسأل المساعد', askSub: 'إجابات سريعة في أي وقت. لأي أمر آخر تحدث مع فريقنا.',
    placeholder: 'اكتب سؤالك…', send: 'إرسال', hello: 'مرحبًا! كيف أساعدك؟', failed: 'تعذّر فتح الدردشة. حاول مرة أخرى.',
    botFailed: 'المساعد مشغول. حاول مرة أخرى أو تحدث مع فريقنا.', off: 'الدعم غير متاح الآن.',
  },
};

function Row({ icon: Icon, label, sub, href, onClick, busy }) {
  const cls = 'flex w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-start transition-colors hover:bg-raised';
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine/10 text-pine">
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Icon size={18} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-ink">{label}</span>
        {sub && <span className="block truncate text-xs text-slate" dir="auto">{sub}</span>}
      </span>
    </>
  );
  if (href) return <a className={cls} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{body}</a>;
  return <button type="button" className={cls} onClick={onClick} disabled={busy}>{body}</button>;
}

export default function Support() {
  const { lang } = useLocale();
  const ar = lang === 'ar';
  const tx = T[ar ? 'ar' : 'en'];
  const nav = useNavigate();
  const info = useSupportInfo();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(-1);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [asking, setAsking] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [msgs, asking]);

  if (!info) return <div className="p-8 text-center text-slate"><Loader2 className="mx-auto animate-spin" /></div>;
  if (!info.enabled) return <div className="p-8 text-center text-slate">{tx.off}</div>;

  const pick = (en, a) => (ar ? a || en : en || a);
  const tagline = pick(info.tagline_en, info.tagline_ar);
  const hours = pick(info.hours_en, info.hours_ar);
  const address = pick(info.address_en, info.address_ar);

  const startChat = async () => {
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/support/open', { lang });
      nav(`/chat/${data.conversation_id}`);
    } catch (e) { setError(e.response?.data?.error || tx.failed); }
    finally { setBusy(false); }
  };

  const ask = async (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || asking) return;
    const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: 'user', content: q }]);
    setText(''); setAsking(true);
    try {
      const { data } = await api.post('/support/ask', { message: q, history, lang });
      setMsgs((m) => [...m, { role: 'assistant', content: data.answer }]);
    } catch (err) {
      setMsgs((m) => [...m, { role: 'assistant', content: err.response?.data?.error || tx.botFailed }]);
    } finally { setAsking(false); }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <SupportContributions />
      <div className="flex flex-col items-center text-center">
        <img src={info.logo_url || '/erydu-logo-transparent.png?v=72af5a48d99b'} alt="" className="h-20 w-20 rounded-3xl border border-line object-contain shadow-sm" />
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink">{info.app_name || 'Erydu'} · {tx.title}</h1>
        {tagline && <p className="mt-1 max-w-md text-sm text-slate">{tagline}</p>}
      </div>

      <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wide text-slate">{tx.contact}</h2>
      <div className="grid gap-2">
        {info.chat_enabled && <Row icon={MessageCircle} label={tx.chat} sub={tx.chatSub} onClick={startChat} busy={busy} />}
        {info.whatsapp_number && <Row icon={MessageCircle} label={tx.wa} sub={`+${info.whatsapp_number}`} href={`https://wa.me/${info.whatsapp_number}`} />}
        {info.phone && <Row icon={Phone} label={tx.phone} sub={info.phone} href={`tel:${String(info.phone).replace(/[^\d+]/g, '')}`} />}
        {info.email && <Row icon={Mail} label={tx.email} sub={info.email} href={`mailto:${info.email}`} />}
        {info.telegram_url && <Row icon={TelegramIcon} label={tx.telegram} href={info.telegram_url} />}
        {info.instagram_url && <Row icon={Globe} label={tx.instagram} href={info.instagram_url} />}
        {info.facebook_url && <Row icon={Globe} label={tx.facebook} href={info.facebook_url} />}
        {info.website_url && <Row icon={Globe} label={tx.website} sub={info.website_url.replace(/^https?:\/\//, '')} href={info.website_url} />}
        {address && (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pine/10 text-pine"><MapPin size={18} /></span>
            <span className="text-sm text-ink" dir="auto"><b>{tx.address}</b><br />{address}</span>
          </div>
        )}
        {hours && (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-pine/10 text-pine"><Clock size={18} /></span>
            <span className="text-sm text-ink" dir="auto"><b>{tx.hours}</b><br />{hours}</span>
          </div>
        )}
      </div>
      {error && <div className="mt-2 text-sm font-bold text-rose-700" role="alert">{error}</div>}

      {info.bot_enabled && (
        <>
          <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wide text-slate">{tx.ask}</h2>
          <div className="rounded-2xl border border-line bg-surface p-3">
            <div className="mb-2 flex items-center gap-2 text-xs text-slate"><Bot size={14} /> {info.bot_name} · {tx.askSub}</div>
            <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pb-1" aria-live="polite">
              <div className="max-w-[85%] self-start rounded-2xl bg-raised px-3 py-2 text-sm text-ink">{tx.hello}</div>
              {msgs.map((m, i) => (
                <div key={i} dir="auto" className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === 'user' ? 'self-end bg-pine text-surface' : 'self-start bg-raised text-ink'}`}>{m.content}</div>
              ))}
              {asking && <div className="self-start rounded-2xl bg-raised px-3 py-2"><Loader2 size={14} className="animate-spin text-slate" /></div>}
              <div ref={endRef} />
            </div>
            <form onSubmit={ask} className="mt-2 flex gap-2">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={tx.placeholder} dir="auto"
                className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 text-sm text-ink" />
              <button type="submit" disabled={asking || !text.trim()} aria-label={tx.send}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-pine text-surface disabled:opacity-40"><Send size={16} /></button>
            </form>
          </div>
        </>
      )}

      {info.faq?.length > 0 && (
        <>
          <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wide text-slate">{tx.faq}</h2>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            {info.faq.map((f, i) => (
              <div key={i} className={i ? 'border-t border-line' : ''}>
                <button type="button" onClick={() => setOpen(open === i ? -1 : i)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm font-bold text-ink" aria-expanded={open === i}>
                  <span dir="auto">{pick(f.q_en, f.q_ar)}</span>
                  <ChevronDown size={16} className={`shrink-0 text-slate transition-transform ${open === i ? 'rotate-180' : ''}`} />
                </button>
                {open === i && <p className="px-4 pb-3 text-sm text-slate" dir="auto">{pick(f.a_en, f.a_ar)}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
