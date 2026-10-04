import { uiText } from "../../../lib/uiText.js";
import { useState } from 'react';

export default function SortingRenderer({ payload, lang, onAnswer, locked }) {
  const categories = payload.categories || [];
  const items = payload.items || [];
  const rtl = lang === 'ar' || lang === 'ku';

  // assignments: { itemIndex: categoryIndex }
  const [assign, setAssign] = useState({});
  const [selected, setSelected] = useState(null);

  const pickItem = (i) => { if (!locked) setSelected(i); };
  const putIn = (ci) => {
    if (locked || selected === null) return;
    setAssign({ ...assign, [selected]: ci });
    setSelected(null);
  };

  const check = () => {
    let correct = 0;
    items.forEach((it, i) => { if (assign[i] === it.category_index) correct++; });
    onAnswer({
      answer_json: { assignments: assign },
      is_correct: correct === items.length,
      score: items.length ? correct / items.length : 0,
      partial: correct > 0 && correct < items.length,
    });
  };

  const unassigned = items.map((_, i) => i).filter(i => assign[i] === undefined);

  return (
    <div className="space-y-4" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="text-sm text-slate">
        {locked ? uiText("Result:") : uiText("Tap an item, then tap a category. Or drag between areas.")}
      </div>

      {/* Unassigned pool */}
      {unassigned.length > 0 && !locked && (
        <div className="flex flex-wrap gap-2 p-3 border-2 border-dashed border-line rounded-xl bg-paper min-h-[60px]">
          {unassigned.map(i => (
            <button
              key={i}
              onClick={() => pickItem(i)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                selected === i ? 'bg-sky-500 text-white' : 'bg-surface border border-line hover:border-sky-300'
              }`}
            >
              {items[i].text}
            </button>
          ))}
        </div>
      )}

      {/* Categories */}
      <div className={`grid gap-3 grid-cols-1 md:grid-cols-${Math.min(categories.length, 3)}`}
           style={{ gridTemplateColumns: `repeat(${categories.length}, minmax(0, 1fr))` }}>
        {categories.map((cat, ci) => {
          const inHere = items.map((_, i) => i).filter(i => assign[i] === ci);
          return (
            <div
              key={ci}
              onClick={() => putIn(ci)}
              className={`rounded-2xl border-2 p-3 min-h-[110px] transition cursor-pointer ${
                selected !== null && !locked ? 'border-sky-400 bg-sky-50' : 'border-line bg-surface'
              }`}
            >
              <div className="text-xs font-bold text-slate-600 uppercase tracking-wide mb-2">{cat}</div>
              <div className="space-y-1">
                {inHere.map(i => {
                  const correct = locked && items[i].category_index === ci;
                  const wrong = locked && items[i].category_index !== ci;
                  return (
                    <div
                      key={i}
                      onClick={(e) => { e.stopPropagation(); if (!locked) { const a = { ...assign }; delete a[i]; setAssign(a); } }}
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        correct ? 'bg-emerald-100 text-emerald-800'
                        : wrong ? 'bg-rose-100 text-rose-800'
                        : 'bg-raised text-slate-700'
                      }`}
                    >
                      {items[i].text}
                      {correct && ' ✅'}
                      {wrong && ' ❌'}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {!locked && (
        <button
          onClick={check}
          disabled={Object.keys(assign).length !== items.length}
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
