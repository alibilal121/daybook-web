import { uiText } from "../../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useLocale } from '../../../contexts/LocaleContext';

export default function TimedMockRenderer({ payload, lang, onAnswer, locked }) {
  const { t } = useLocale();
  const total = payload.duration_seconds || 600;
  const rtl = lang === 'ar' || lang === 'ku';
  const [remaining, setRemaining] = useState(total);

  useEffect(() => {
    if (locked) return;
    const t = setInterval(() => setRemaining(r => Math.max(0, r - 1)), 1000);
    return () => clearInterval(t);
  }, [locked]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  return (
    <div className="space-y-5" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="text-center">
        <div className="text-6xl mb-3">📝</div>
        <div className="text-2xl font-extrabold text-ink">{payload.title}</div>
        {payload.description && <p className="text-slate mt-2">{payload.description}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-line bg-surface p-4 text-center">
          <div className="text-xs text-slate uppercase font-bold">{t('school.duration')}</div>
          <div className="text-2xl font-extrabold text-ink mt-1 tabular-nums">
            {mm}:{ss}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-line bg-surface p-4 text-center">
          <div className="text-xs text-slate uppercase font-bold">{t('school.questions')}</div>
          <div className="text-2xl font-extrabold text-ink mt-1">
            {payload.item_ids?.length || 0}
          </div>
        </div>
      </div>

      {!locked && (
        <button
          onClick={() => onAnswer({ is_correct: true, score: 1, answer_json: { acknowledged: true } })}
          className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700"
        >{uiText("Begin Mock Exam")}</button>
      )}

      {locked && (
        <div className="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-200 text-center text-emerald-800 font-bold">{uiText("✅ Exam session acknowledged")}</div>
      )}
    </div>
  );
}
