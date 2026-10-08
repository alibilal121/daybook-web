import { useNavigate } from 'react-router-dom';
import { useLocale } from '../../contexts/LocaleContext';
import { proText, fill } from '../../lib/pro';

/** Shown instead of a lesson when the API answers DAILY_LESSON_LIMIT. */
export default function DailyLimit({ info }) {
  const nav = useNavigate();
  const { lang } = useLocale();
  const tx = proText(lang);
  const time = info?.resets_at
    ? new Date(info.resets_at).toLocaleTimeString(lang === 'ar' ? 'ar' : undefined, { hour: '2-digit', minute: '2-digit' })
    : '';
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <div className="text-6xl mb-4" aria-hidden="true">🌙</div>
        <h1 className="text-2xl font-extrabold text-ink mb-2">{tx.limitTitle}</h1>
        <p className="text-slate mb-8">{fill(tx.limitBody, { time })}</p>
        <button
          onClick={() => nav('/pro')}
          className="w-full h-12 mb-3 rounded-2xl bg-amber-500 text-white font-extrabold uppercase tracking-wide shadow-[0_4px_0_0_#b45309] active:translate-y-[4px] active:shadow-none transition"
        >{tx.goPro}</button>
        <button
          onClick={() => nav(-1)}
          className="w-full h-12 rounded-2xl border-2 border-line font-extrabold text-ink"
        >{tx.back}</button>
      </div>
    </div>
  );
}
