// InteractiveBlocks.jsx — shared renderers for True/False, Matching,
// Flashcards, and Quiz. Used by admin preview AND student viewer.

import { useEffect, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';

// ─────────────────────────────────────────────────────────────
// True / False
// ─────────────────────────────────────────────────────────────
export function TrueFalseBlock({ props, onAnswer, locked, initialAnswer }) {
  const { t } = useLocale();
  const [picked, setPicked] = useState(
    initialAnswer?.answer_json?.picked ?? null
  );
  const [revealed, setRevealed] = useState(!!initialAnswer);

  const answer = props?.answer === true;
  const question = props?.question || '';
  const explanation = props?.explanation || '';

  const choose = (val) => {
    if (locked || picked !== null) return;
    setPicked(val);
    setRevealed(true);
    const correct = val === answer;
    onAnswer?.({ is_correct: correct, score: correct ? 1 : 0, answer_json: { picked: val } });
  };

  const isRight = picked !== null && picked === answer;

  return (
    <div className="my-5 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        True or False
      </div>
      <p className="mb-4 text-base font-medium text-zinc-900">{question || '—'}</p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={locked || picked !== null}
          onClick={() => choose(true)}
          className={
            'flex-1 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed ' +
            (picked === true
              ? (isRight ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800')
              : 'border-zinc-200 text-zinc-700 hover:border-emerald-300 hover:bg-emerald-50/40 disabled:opacity-60')
          }
        >
          ✓ True
        </button>
        <button
          type="button"
          disabled={locked || picked !== null}
          onClick={() => choose(false)}
          className={
            'flex-1 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed ' +
            (picked === false
              ? (isRight ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800')
              : 'border-zinc-200 text-zinc-700 hover:border-rose-300 hover:bg-rose-50/40 disabled:opacity-60')
          }
        >
          ✗ False
        </button>
      </div>
      {revealed && (
        <div className={
          'mt-4 rounded-lg border p-3 text-sm ' +
          (isRight ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-900')
        }>
          <div className="font-semibold">{isRight ? '✅ Correct' : '❌ Not quite'}</div>
          {!isRight && (
            <div className="mt-1 text-xs">{t('lesson.correctAnswerIs')} <strong>{answer ? t('common.true') : t('common.false')}</strong>.</div>
          )}
          {explanation && <div className="mt-1 text-xs opacity-90">{explanation}</div>}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Matching (click-to-match)
// ─────────────────────────────────────────────────────────────
function shuffleStable(arr, seed) {
  // Deterministic shuffle — same order every render for a given pair set
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function MatchingBlock({ props, onAnswer, locked, initialAnswer }) {
  const pairs = Array.isArray(props?.pairs) ? props.pairs : [];
  const title = props?.title || '';

  const [rightOrder] = useState(() => shuffleStable(pairs.map((p, i) => i), pairs.length * 31 + 7));
  const [selectedLeft, setSelectedLeft] = useState(null);
  const [matched, setMatched] = useState(initialAnswer?.answer_json?.matched || {});
  const [wrongFlash, setWrongFlash] = useState(null);
  const [allDone, setAllDone] = useState(!!initialAnswer);

  const clickLeft = (i) => {
    if (locked || matched[i] !== undefined) return;
    setSelectedLeft(i);
  };

  const clickRight = (i) => {
    if (locked || Object.values(matched).includes(i)) return;
    if (selectedLeft === null) return;

    const correct = selectedLeft === i;
    if (correct) {
      const next = { ...matched, [selectedLeft]: i };
      setMatched(next);
      setSelectedLeft(null);
      if (Object.keys(next).length === pairs.length) {
        setAllDone(true);
        onAnswer?.({ is_correct: true, score: 1, answer_json: { matched: next } });
      }
    } else {
      setWrongFlash({ left: selectedLeft, right: i });
      setTimeout(() => {
        setWrongFlash(null);
        setSelectedLeft(null);
      }, 700);
    }
  };

  if (pairs.length === 0) return null;

  return (
    <div className="my-5 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        Matching
      </div>
      {title && <p className="mb-3 text-sm font-medium text-zinc-800">{title}</p>}
      <div className="grid grid-cols-2 gap-3">
        {/* Left column */}
        <div className="space-y-2">
          {pairs.map((p, i) => {
            const isMatched = matched[i] !== undefined;
            const isSelected = selectedLeft === i;
            const isWrong = wrongFlash?.left === i;
            return (
              <button
                key={`L${i}`}
                type="button"
                disabled={locked || isMatched}
                onClick={() => clickLeft(i)}
                className={
                  'w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ' +
                  (isMatched
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 cursor-default'
                    : isWrong
                      ? 'border-rose-400 bg-rose-50 text-rose-800'
                      : isSelected
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500/20'
                        : 'border-zinc-200 text-zinc-700 hover:border-emerald-300 hover:bg-zinc-50')
                }
              >
                {p.left || '—'}
              </button>
            );
          })}
        </div>
        {/* Right column */}
        <div className="space-y-2">
          {rightOrder.map((ri) => {
            const p = pairs[ri];
            const isMatched = Object.values(matched).includes(ri);
            const isWrong = wrongFlash?.right === ri;
            return (
              <button
                key={`R${ri}`}
                type="button"
                disabled={locked || isMatched || selectedLeft === null}
                onClick={() => clickRight(ri)}
                className={
                  'w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ' +
                  (isMatched
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 cursor-default'
                    : isWrong
                      ? 'border-rose-400 bg-rose-50 text-rose-800'
                      : selectedLeft === null
                        ? 'border-zinc-200 text-zinc-400'
                        : 'border-zinc-200 text-zinc-700 hover:border-emerald-300 hover:bg-zinc-50')
                }
              >
                {p.right || '—'}
              </button>
            );
          })}
        </div>
      </div>
      {allDone && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">
          ✅ All matched — well done!
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Flashcards (flip on click)
// ─────────────────────────────────────────────────────────────
export function FlashcardsBlock({ props }) {
  const cards = Array.isArray(props?.cards) ? props.cards : [];
  const title = props?.title || '';
  const [flipped, setFlipped] = useState({});

  if (cards.length === 0) return null;

  return (
    <div className="my-5">
      <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        Flashcards
      </div>
      {title && <p className="mb-3 text-sm font-medium text-zinc-800">{title}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {cards.map((c, i) => {
          const isFlipped = !!flipped[i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => setFlipped(f => ({ ...f, [i]: !f[i] }))}
              style={{ perspective: '1000px' }}
              className="aspect-[3/2] w-full"
              aria-pressed={isFlipped}
            >
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  transition: 'transform 0.45s',
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                }}
              >
                {/* Front */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    position: 'absolute',
                    inset: 0,
                  }}
                  className="rounded-xl border border-zinc-200 bg-white flex items-center justify-center p-4 text-center text-sm font-medium text-zinc-900"
                >
                  {c.front || '—'}
                </div>
                {/* Back */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                    position: 'absolute',
                    inset: 0,
                  }}
                  className="rounded-xl border border-emerald-300 bg-emerald-50 flex items-center justify-center p-4 text-center text-sm font-medium text-emerald-900"
                >
                  {c.back || '—'}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-zinc-400">Tap a card to reveal the other side.</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Quiz (single-choice with feedback)
// ─────────────────────────────────────────────────────────────
export function QuizBlock({ props, onAnswer, locked, initialAnswer }) {
  const [picked, setPicked] = useState(
    typeof initialAnswer?.answer_json?.picked === 'number'
      ? initialAnswer.answer_json.picked
      : null
  );

  const question = props?.question || '';
  const options = Array.isArray(props?.options) ? props.options : [];
  const answerIndex = typeof props?.answerIndex === 'number' ? props.answerIndex : 0;
  const explanation = props?.explanation || '';

  const choose = (i) => {
    if (locked || picked !== null) return;
    setPicked(i);
    const correct = i === answerIndex;
    onAnswer?.({ is_correct: correct, score: correct ? 1 : 0, answer_json: { picked: i } });
  };

  if (options.length === 0) return null;

  return (
    <div className="my-5 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        Quiz
      </div>
      <p className="mb-4 text-base font-medium text-zinc-900">{question || '—'}</p>
      <div className="space-y-2">
        {options.map((opt, i) => {
          const isPicked = picked === i;
          const isRight = i === answerIndex;
          const showRight = picked !== null && isRight;
          const showWrong = picked !== null && isPicked && !isRight;
          return (
            <button
              key={i}
              type="button"
              disabled={locked || picked !== null}
              onClick={() => choose(i)}
              className={
                'w-full rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-not-allowed ' +
                (showRight
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium'
                  : showWrong
                    ? 'border-rose-300 bg-rose-50 text-rose-900 font-medium'
                    : 'border-zinc-200 text-zinc-800 hover:border-emerald-300 hover:bg-zinc-50')
              }
            >
              <span className="inline-block w-5 text-zinc-400">{String.fromCharCode(65 + i)}.</span>
              {opt || '—'}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className={
          'mt-4 rounded-lg border p-3 text-sm ' +
          (picked === answerIndex
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-rose-200 bg-rose-50 text-rose-900')
        }>
          <div className="font-semibold">
            {picked === answerIndex ? '✅ Correct' : '❌ Not quite'}
          </div>
          {explanation && <div className="mt-1 text-xs opacity-90">{explanation}</div>}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Writing (free-text response, auto-pass)
// ─────────────────────────────────────────────────────────────
export function WritingBlock({ props, onAnswer, locked, initialAnswer, isAr }) {
  const prompt = props?.prompt || '';
  const hint = props?.hint || '';
  const sample = props?.sample || '';
  const minLength = Number(props?.minLength) || 1;
  const maxLength = Number(props?.maxLength) || 200;
  const rows = Number(props?.rows) || 3;

  const savedText = initialAnswer?.answer_json?.text || '';
  const [text, setText] = useState(savedText);
  const [submitted, setSubmitted] = useState(!!savedText);

  useEffect(() => {
    if (initialAnswer?.answer_json?.text) {
      setText(initialAnswer.answer_json.text);
      setSubmitted(true);
    } else {
      setText('');
      setSubmitted(false);
    }
  }, [initialAnswer]);

  const canSubmit = text.trim().length >= minLength;
  const isLocked = locked || submitted;

  const submit = () => {
    if (!canSubmit || submitted) return;
    const trimmed = text.trim();
    setSubmitted(true);
    onAnswer?.({
      is_correct: true,
      score: 1,
      answer_json: { text: trimmed },
    });
  };

  return (
    <div className="my-5 rounded-xl border border-zinc-200 bg-white p-5" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        {isAr ? 'اكتب' : 'Write'}
      </div>

      <p className="mb-3 text-base font-medium text-zinc-900">{prompt || '—'}</p>

      {hint && (
        <p className="mb-2 text-xs text-zinc-500">
          <span className="font-medium">{isAr ? 'تلميح' : 'Hint'}:</span> {hint}
        </p>
      )}

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, maxLength))}
        disabled={isLocked}
        rows={rows}
        placeholder={isAr ? 'اكتب هنا…' : 'Type here…'}
        className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-zinc-50 disabled:text-zinc-600"
      />

      <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
        <span className="tabular-nums">{text.length} / {maxLength}</span>
        {!isLocked && (
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isAr ? 'تحقّق' : 'Check'}
          </button>
        )}
      </div>

      {submitted && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <div className="font-semibold">
            {isAr ? '✓ أحسنت!' : '✓ Great effort!'}
          </div>
          {sample && (
            <div className="mt-2 text-xs">
              <span className="font-medium">{isAr ? 'إجابة نموذجية' : 'Sample answer'}:</span>{' '}
              <span className="font-mono text-sm">{sample}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
