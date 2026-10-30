import { uiText } from "../../../lib/uiText.js";
import { useState } from 'react';

const splitText = (text) => text.split(/_{2,}/);   // splits on ___+ markers

export default function FillBlankRenderer({ payload, lang, onAnswer, locked }) {
  const parts = splitText(payload.text || '');
  const blanks = payload.blanks || [];
  const [values, setValues] = useState(Array(blanks.length).fill(''));
  const rtl = lang === 'ar' || lang === 'ku';

  const check = () => {
    if (values.some(v => !v.trim())) return;
    let correct = 0;
    const details = blanks.map((b, i) => {
      const accepted = (b.accepted_answers || []).map(String);
      const cs = !!b.case_sensitive;
      const user = cs ? values[i].trim() : values[i].trim().toLowerCase();
      const match = accepted.some(a => (cs ? a : a.toLowerCase()) === user);
      if (match) correct++;
      return { i, user: values[i], match };
    });
    const score = blanks.length ? correct / blanks.length : 0;
    onAnswer({
      answer_json: { values, details },
      is_correct: correct === blanks.length,
      score,
      partial: correct > 0 && correct < blanks.length,
    });
  };

  return (
    <div className="space-y-5" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="text-lg leading-loose text-ink">
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < blanks.length && (
              <input
                type="text"
                value={values[i]}
                disabled={locked}
                onChange={(e) => {
                  const next = [...values];
                  next[i] = e.target.value;
                  setValues(next);
                }}
                className={`inline-block mx-1 w-32 px-2 py-1 rounded-lg border-b-2 text-center font-bold focus:outline-none ${
                  locked
                    ? (blanks[i].accepted_answers || []).some(a => a.toLowerCase() === values[i].trim().toLowerCase())
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-rose-500 bg-rose-50 text-rose-800'
                    : 'border-sky-500 bg-sky-50 focus:border-sky-600'
                }`}
              />
            )}
          </span>
        ))}
      </div>

      {!locked && (
        <button
          onClick={check}
          disabled={values.some(v => !v.trim())}
          className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-40"
        >{uiText("Check")}</button>
      )}

      {locked && payload.explanation && (
        <div className="p-4 rounded-xl bg-paper border border-line text-sm text-slate-700">
          💡 {payload.explanation}
        </div>
      )}
    </div>
  );
}
