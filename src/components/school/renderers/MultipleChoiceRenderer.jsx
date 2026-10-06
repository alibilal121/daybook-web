import { useEffect, useState } from 'react';

export default function MultipleChoiceRenderer({ payload, lang, onAnswer, locked, examMode, initialAnswer }) {
  const [selected, setSelected] = useState(initialAnswer?.selected_index ?? null);
  const rtl = lang === 'ar' || lang === 'ku';

  const opts = payload.options || [];

  // Exam mode: keys 1-4 (or A-D) pick an option.
  useEffect(() => {
    if (!examMode || locked) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target?.tagName || '')) return;
      const n = '1234567'.indexOf(e.key);
      if (n >= 0 && n < opts.length) pick(n);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examMode, locked, opts.length]);

  const report = (i) => onAnswer({
    answer_json: { selected_index: i },
    is_correct: i === payload.correct_index,
    score: i === payload.correct_index ? 1 : 0,
    distractor_index: i,
  });

  const pick = (i) => {
    if (locked) return;
    setSelected(i);
    // In an exam the answer counts as soon as it is chosen and can be changed until submission.
    if (examMode) report(i);
  };

  const submit = () => {
    if (selected === null) return;
    report(selected);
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
              className={`w-full text-start px-4 py-3 rounded-2xl border-2 font-medium transition ${
                isCorrect ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                : isWrongPick ? 'border-rose-500 bg-rose-50 text-rose-900'
                : isSelected ? 'border-blue-500 bg-blue-50'
                : 'border-line bg-white hover:border-blue-300'
              }`}
            >
              <span className="inline-block w-6 font-bold text-slate-500">{String.fromCharCode(65 + i)}.</span>
              {o}
              {isCorrect && <span className="float-end">✅</span>}
              {isWrongPick && <span className="float-end">❌</span>}
            </button>
          );
        })}
      </div>

      {!locked && !examMode && (
        <button
          onClick={submit}
          disabled={selected === null}
          className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:opacity-40"
        >
          Check
        </button>
      )}

      {locked && payload.explanation && (
        <div className="mt-4 p-4 rounded-xl bg-zinc-50 border border-line text-sm text-slate-700">
          💡 {payload.explanation}
        </div>
      )}
    </div>
  );
}
