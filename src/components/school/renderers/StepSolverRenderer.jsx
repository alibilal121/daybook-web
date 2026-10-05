import { uiText } from "../../../lib/uiText.js";
import { useState } from 'react';

export default function StepSolverRenderer({ payload, lang, onAnswer, locked }) {
  const steps = payload.steps || [];
  const rtl = lang === 'ar' || lang === 'ku';

  const [values, setValues] = useState(Array(steps.length).fill(''));
  const [stepState, setStepState] = useState(Array(steps.length).fill(null)); // null | 'correct' | 'wrong'

  const normalize = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const checkStep = (i) => {
    const accepted = (steps[i].accepted_answers || []).map(normalize);
    const ok = accepted.includes(normalize(values[i]));
    const next = [...stepState];
    next[i] = ok ? 'correct' : 'wrong';
    setStepState(next);
    if (ok && i + 1 < steps.length) setValues(values.map((v, j) => j === i ? v : v));
  };

  const allCorrect = stepState.every(s => s === 'correct');
  const anyWrong = stepState.some(s => s === 'wrong');

  const finish = () => {
    const correct = stepState.filter(s => s === 'correct').length;
    onAnswer({
      answer_json: { values, stepState },
      is_correct: allCorrect,
      score: steps.length ? correct / steps.length : 0,
      partial: correct > 0 && correct < steps.length,
    });
  };

  return (
    <div className="space-y-5" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="text-xl font-bold text-ink">{payload.prompt}</div>

      <div className="space-y-4">
        {steps.map((step, i) => {
          const canEdit = !locked && (i === 0 || stepState[i - 1] === 'correct');
          const state = stepState[i];
          return (
            <div key={i} className={`rounded-2xl border-2 p-4 ${
              state === 'correct' ? 'border-emerald-300 bg-emerald-50'
              : state === 'wrong' ? 'border-rose-300 bg-rose-50'
              : canEdit ? 'border-sky-200 bg-surface'
              : 'border-line bg-paper opacity-60'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="text-sm font-medium text-slate-700">
                  {step.step_label || `Step ${i + 1}`}
                </span>
                {state === 'correct' && <span className="ml-auto text-emerald-600 text-lg">✅</span>}
                {state === 'wrong' && <span className="ml-auto text-rose-600 text-lg">❌</span>}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={values[i]}
                  onChange={(e) => {
                    const next = [...values];
                    next[i] = e.target.value;
                    setValues(next);
                  }}
                  disabled={!canEdit && !(state === 'wrong')}
                  className="flex-1 h-11 px-3 rounded-xl border border-line font-mono text-sm focus:outline-none focus:border-sky-500"
                  placeholder={canEdit ? uiText("Type your step…") : uiText("Complete previous step first")}
                />
                {canEdit && state !== 'correct' && (
                  <button
                    onClick={() => checkStep(i)}
                    disabled={!values[i].trim()}
                    className="h-11 px-4 rounded-xl bg-sky-600 text-white font-bold hover:bg-sky-700 disabled:opacity-40"
                  >{uiText("Check")}</button>
                )}
              </div>

              {state === 'wrong' && step.hint && (
                <div className="mt-2 text-xs text-rose-700">{uiText("💡 Hint: ")}{step.hint}</div>
              )}
            </div>
          );
        })}
      </div>

      {!locked && allCorrect && (
        <button
          onClick={finish}
          className="w-full h-12 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700"
        >{uiText("Finish")}</button>
      )}

      {!locked && anyWrong && stepState[stepState.length - 1] !== 'correct' && (
        <button
          onClick={finish}
          className="w-full h-10 rounded-xl border-2 border-line text-sm text-slate-600 hover:bg-paper"
        >{uiText("Give up and continue")}</button>
      )}

      {locked && payload.explanation && (
        <div className="p-4 rounded-xl bg-paper border border-line text-sm text-slate-700">
          💡 {payload.explanation}
        </div>
      )}
    </div>
  );
}
