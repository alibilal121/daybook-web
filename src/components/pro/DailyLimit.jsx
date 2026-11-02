import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import { proText, fill } from '../../lib/pro';
import LessonFeedbackUnlock from './LessonFeedbackUnlock';


/** Daily lesson limit. Feedback is an explicit follow-up action, never auto-opened. */
export default function DailyLimit({ info, overlay = false, onRequestMore, onClose }) {
  const nav = useNavigate();
  const { lang } = useLocale();
  const [showFeedback, setShowFeedback] = useState(false);
  const isAr = lang === 'ar';
  const rewardsEnabled = info?.feedback_available === true;

  const tx = proText(lang);
  const time = info?.resets_at
    ? new Date(info.resets_at).toLocaleTimeString(lang === 'ar' ? 'ar' : undefined, { hour: '2-digit', minute: '2-digit' })
    : '';

  const panel = (
    <div className="text-center w-full max-w-lg rounded-2xl border border-line bg-surface p-4 shadow-2xl sm:p-6" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="text-6xl mb-4" aria-hidden="true">🌙</div>
      <h1 className="text-2xl font-extrabold text-ink mb-2">{tx.limitTitle}</h1>
      <p className="text-slate mb-8">{fill(tx.limitBody, { time })}</p>
      <button
        onClick={() => nav('/pro')}
        className="w-full h-12 mb-3 rounded-2xl bg-amber-500 text-white font-extrabold uppercase tracking-wide shadow-[0_4px_0_0_#b45309] active:translate-y-[4px] active:shadow-none transition"
      >{tx.goPro}</button>
      <button
        type="button"
        onClick={() => rewardsEnabled ? (onRequestMore ? onRequestMore() : setShowFeedback(true)) : nav('/support')}
        className="w-full min-h-12 mb-3 rounded-2xl border-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-sm sm:text-base font-extrabold text-emerald-900 hover:bg-emerald-100 transition"
      >{rewardsEnabled ? (isAr ? '💡 طلب فتح درس إضافي' : '💡 Request an additional lesson') : (isAr ? 'تواصل مع الدعم' : 'Contact support')}</button>
      {!rewardsEnabled && <p className="mb-4 text-xs leading-6 text-slate">
        {isAr ? 'يمكنك التواصل مع فريق الدعم للمساعدة.' : 'Contact our support team if you need help.'}
      </p>}
      <button
        onClick={() => overlay && onClose ? onClose() : nav(-1)}
        className="w-full h-12 rounded-2xl border-2 border-line font-extrabold text-ink"
      >{tx.back}</button>
    </div>
  );

  return (
    <>
      {overlay
        ? <div className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-slate-950/35 p-4 backdrop-blur-sm">{panel}</div>
        : <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-8">{panel}</div>}
      {rewardsEnabled && showFeedback && <LessonFeedbackUnlock overlay onClose={() => setShowFeedback(false)} onRetry={() => window.location.reload()} />}
    </>
  );
}