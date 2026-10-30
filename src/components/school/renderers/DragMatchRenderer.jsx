import { uiText } from "../../../lib/uiText.js";
import { useState } from 'react';

export default function DragMatchRenderer({ payload, lang, onAnswer, locked }) {
  const left  = payload.left_items  || [];
  const right = payload.right_items || [];
  const pairs = payload.correct_pairs || [];
  const rtl = lang === 'ar' || lang === 'ku';

  // matches: { leftIdx: rightIdx }
  const [matches, setMatches] = useState({});
  const [pickLeft, setPickLeft] = useState(null);

  const pickL = (i) => { if (locked) return; setPickLeft(i); };
  const pickR = (j) => {
    if (locked || pickLeft === null) return;
    setMatches({ ...matches, [pickLeft]: j });
    setPickLeft(null);
  };
  const clear = (i) => {
    if (locked) return;
    const m = { ...matches }; delete m[i]; setMatches(m);
  };

  const usedRight = new Set(Object.values(matches));

  const check = () => {
    let correct = 0;
    for (const [li, rj] of Object.entries(matches)) {
      if (pairs.some(([a, b]) => a === +li && b === rj)) correct++;
    }
    onAnswer({
      answer_json: { matches },
      is_correct: correct === pairs.length && Object.keys(matches).length === pairs.length,
      score: pairs.length ? correct / pairs.length : 0,
      partial: correct > 0 && correct < pairs.length,
    });
  };

  return (
    <div className="space-y-4" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="text-sm text-slate mb-2">
        {locked ? uiText("Result:") : uiText("Tap a left item, then tap its match on the right.")}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* LEFT */}
        <div className="space-y-2">
          {left.map((l, i) => {
            const linked = matches[i] !== undefined;
            const isRight = locked && pairs.some(([a, b]) => a === i && b === matches[i]);
            return (
              <button
                key={i}
                onClick={() => (linked ? clear(i) : pickL(i))}
                className={`w-full px-3 py-2 rounded-xl text-sm font-medium text-left transition ${
                  locked
                    ? isRight ? 'bg-emerald-100 border-2 border-emerald-500'
                              : linked ? 'bg-rose-100 border-2 border-rose-500'
                              : 'bg-surface border-2 border-line'
                    : pickLeft === i ? 'bg-sky-100 border-2 border-sky-500'
                    : linked ? 'bg-emerald-50 border-2 border-emerald-300'
                    : 'bg-surface border-2 border-line hover:border-sky-300'
                }`}
              >
                {l}
                {linked && <span className="ml-2 text-xs text-slate">→ {right[matches[i]]}</span>}
              </button>
            );
          })}
        </div>

        {/* RIGHT */}
        <div className="space-y-2">
          {right.map((r, j) => {
            const used = usedRight.has(j);
            return (
              <button
                key={j}
                onClick={() => pickR(j)}
                disabled={used && !locked}
                className={`w-full px-3 py-2 rounded-xl text-sm font-medium text-left transition ${
                  used ? 'bg-raised text-slate-400 border-2 border-line' : 'bg-surface border-2 border-line hover:border-emerald-300'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>

      {!locked && (
        <button
          onClick={check}
          disabled={Object.keys(matches).length === 0}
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
