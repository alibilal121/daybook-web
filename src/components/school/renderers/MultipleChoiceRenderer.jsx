import { uiText } from "../../../lib/uiText.js";
import { useState } from 'react';

export default function MultipleChoiceRenderer({ payload, lang, onAnswer, locked }) {
  const [selected, setSelected] = useState(null);
  const rtl = lang === 'ar' || lang === 'ku';

  const opts = payload.options || [];

  const pick = (i) => {
    if (locked) return;
    setSelected(i);
  };

  const submit = () => {
    if (selected === null) return;
    onAnswer({
      answer_json: { selected_index: selected },
      is_correct: selected === payload.correct_index,
      score: selected === payload.correct_index ? 1 : 0,
      distractor_index: selected,
    });
  };

  return (
    <div className="space-y-5" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="text-xl font-bold text-ink leading-relaxed">{payload.question}</div>

      {payload.image_url && (
        <img src={payload.image_url} alt="" className="rounded-xl max-h-64 object-contain" />
      )}

      <div className="space-y-3">
        {opts.map((o, i) => {
          const isSelected = selected === i;
          const isCorrect = locked && i === payload.correct_index;
          const isWrongPick = locked && isSelected && i !== payload.correct_index;
          return (
            <button
              key={i}
              onClick={() => pick(i)}
              disabled={locked}
              className={`w-full text-left px-4 py-3 rounded-2xl border-2 font-medium transition ${
                isCorrect ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                : isWrongPick ? 'border-rose-500 bg-rose-50 text-rose-900'
                : isSelected ? 'border-sky-500 bg-sky-50'
                : 'border-line bg-surface hover:border-sky-300'
              }`}
            >
              <span className="inline-block w-6 font-bold text-slate-500">{String.fromCharCode(65 + i)}.</span>
              {o}
              {isCorrect && <span className="float-right">✅</span>}
              {isWrongPick && <span className="float-right">❌</span>}
            </button>
          );
        })}
      </div>

      {!locked && (
        <button
          onClick={submit}
          disabled={selected === null}
          className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-40"
        >{uiText("Check")}</button>
      )}

      {locked && payload.explanation && (
        <div className="mt-4 p-4 rounded-xl bg-paper border border-line text-sm text-slate-700">
          💡 {payload.explanation}
        </div>
      )}
    </div>
  );
}
