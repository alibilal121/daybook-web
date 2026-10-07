import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Headphones, Undo2, X } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { bookTitle, coverSrc } from '../../lib/shelfBooks';
import './ContinueReading.css';

const KEY = 'home_hidden_reading';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
const TEXT = {
  kicker: ['KEEP READING', 'تابع القراءة'],
  button: ['Continue reading', 'تابع القراءة'],
  read: ['read', 'مقروء'],
  hide: ['Hide from home', 'إخفاء من الرئيسية'],
  hidden: ['Hidden from home. It comes back when you read again.', 'تم الإخفاء. يعود عندما تقرأ مجددًا.'],
  undo: ['Undo', 'تراجع'],
  yours: ['Your own book', 'كتابك الخاص'],
};

/**
 * The book you read last, with a button to carry on. Like the lesson cards, it can be dismissed:
 * the × hides it until you read again (the hidden time is compared with the last-read time).
 */
export default function ContinueReading() {
  const { locale } = useLocale();
  const ar = /^(ar|fa|he|ur|ckb|ku)([-_]|$)/i.test(locale || '');
  const q = (k) => TEXT[k][ar ? 1 : 0];
  const [item, setItem] = useState(null);
  const [justHidden, setJustHidden] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.allSettled([api.get('/marketplace/in-progress', { params: { limit: 3 } }), api.get('/library/mine')]).then(([a, b]) => {
      if (!live) return;
      const shop = (a.status === 'fulfilled' && Array.isArray(a.value.data) ? a.value.data : []).filter((x) => (x.overall_pct || 0) < 100 && x.last_read_at)
        .map((x) => ({ key: 'b' + x.id, at: new Date(x.last_read_at).getTime(), title: bookTitle(x, locale), cover: coverSrc(x.cover_url), pct: x.overall_pct || 0, sub: x.last_lesson_title || '', to: x.last_lesson_id ? `/library/${x.id}/read/${x.last_lesson_id}` : `/library/${x.id}`, audio: !!x.has_audio }));
      const mine = (b.status === 'fulfilled' && Array.isArray(b.value.data) ? b.value.data : []).filter((x) => x.last_read_at && (x.progress_pct || 0) < 100)
        .map((x) => ({ key: 'u' + x.id, at: new Date(x.last_read_at).getTime(), title: x.title, cover: '', pct: x.progress_pct || 0, sub: q('yours'), to: `/library/mine/${x.id}` }));
      const hidden = read();
      const last = [...shop, ...mine].sort((m, n) => n.at - m.at).find((x) => !(hidden[x.key] >= x.at)); // hidden until it is read again
      setItem(last || null);
    });
    return () => { live = false; };
  }, [locale]); // eslint-disable-line react-hooks/exhaustive-deps

  const hide = useCallback(() => {
    if (!item) return;
    write({ ...read(), [item.key]: Date.now() });
    setJustHidden(true);
    setTimeout(() => setJustHidden(false), 6000);
  }, [item]);
  const undo = () => { if (!item) return; const h = read(); delete h[item.key]; write(h); setJustHidden(false); };

  if (!item) return null;
  if (justHidden) {
    return <div className="cr-hidden" role="status"><span>{q('hidden')}</span><button type="button" onClick={undo}><Undo2 size={14} aria-hidden="true" /> {q('undo')}</button></div>;
  }
  return (
    <section className="cr-card" aria-label={q('kicker')}>
      <Link to={item.to} className="cr-link">
        <div className="cr-cover" aria-hidden="true">
          {item.cover ? <img src={item.cover} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : null}
          <BookOpen size={22} strokeWidth={1.3} />
        </div>
        <div className="cr-body">
          <span className="cr-kicker">{item.audio ? <Headphones size={12} aria-hidden="true" /> : null}{q('kicker')}</span>
          <h3 dir="auto">{item.title}</h3>
          {item.sub ? <p dir="auto">{item.sub}</p> : null}
          <div className="cr-bar" role="progressbar" aria-valuenow={item.pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: item.pct + '%' }} /></div>
          <span className="cr-meta">{item.pct}% {q('read')}</span>
        </div>
        <span className="cr-go"><ArrowRight size={16} aria-hidden="true" /><span className="cr-go-label">{q('button')}</span></span>
      </Link>
      <button type="button" className="cr-hide" onClick={hide} aria-label={q('hide')} title={q('hide')}><X size={15} aria-hidden="true" /></button>
    </section>
  );
}
