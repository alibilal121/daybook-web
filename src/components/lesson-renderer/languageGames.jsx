import { uiText } from "../../lib/uiText.js";
// languageGames.jsx — 6 games for language learning (self-graded).
// Reuses gameKit for shared UI. Each game receives a full `exercise` object
// (from the `exercises` table) and calls onComplete(correct) when done.
import React, { useMemo, useRef, useState } from 'react';
import {
  Tile, PrimaryBtn, GhostBtn, Stat, Heart,
  useTimers, useDragDrop, sfx,
  arr, nonEmpty, int, clamp, isRTL, norm, normLetter, isLetter, shuffle, shuffleNotSame, themeOf, PALETTE, useKitStyles,
} from './gameKit';
import { buildWordSearch, buildCrossword } from './gameGenerators';
import { useLocale } from '../../contexts/LocaleContext';

/* Every game shares this shell — title bar + body + close. */
function GameFrame({ kind, title, children, onSkip }) {
  useKitStyles();
  const theme = themeOf(`custom.${kind}`);
  const meta = { check: '⌨️', words: '📚', logic: '🧩', arcade: '⚡', class: '🎓' };
  return (
    <div className="gb-root mt-4 rounded-2xl border-2 border-line bg-surface overflow-hidden shadow-sm">
      <header className={`${theme.band} flex items-center gap-3 px-4 py-2.5 text-white`}>
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-surface text-lg">{meta[kind] || '🎮'}</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold leading-tight" dir="auto">{title}</h3>
        </div>
        {onSkip && <button type="button" onClick={onSkip} className="text-xs text-white/70 hover:text-white">{uiText("skip")}</button>}
      </header>
      <div className="p-4">{children}</div>
    </div>
  );
}

/* ───────────── 1. Unscramble (letters) ───────────── */
export function UnscrambleGame({ exercise, onComplete }) {
  const answer = String(exercise.correct_answer || '').trim();
  const letters = useMemo(() => Array.from(answer.replace(/\s+/g, '')), [answer]);
  const pieces = useMemo(() => shuffleNotSame(letters.map((v, id) => ({ id, v })), letters.length, p => p.v), [letters]);
  const [picked, setPicked] = useState([]);
  const [wrong, setWrong] = useState(0);
  const [flash, setFlash] = useState(null);
  if (letters.length < 2) return <GameFrame kind="words" title={exercise.question || 'Unscramble'}><p className="text-sm text-slate">{uiText("This exercise is not configured.")}</p></GameFrame>;

  const tapPiece = (id) => {
    if (flash === 'ok') return;
    if (picked.includes(id)) {
      setPicked(p => p.filter(x => x !== id));
      sfx('tap');
      return;
    }
    const next = [...picked, id];
    setPicked(next);
    sfx('tap');
    if (next.length !== pieces.length) return;
    const built = next.map(pid => pieces.find(p => p.id === pid).v).join('');
    if (norm(built) === norm(answer.replace(/\s+/g, ''))) {
      setFlash('ok'); sfx('win');
      setTimeout(() => onComplete(true), 900);
    } else {
      setFlash('bad'); sfx('bad'); setWrong(w => w + 1);
      setTimeout(() => { setPicked([]); setFlash(null); }, 700);
    }
  };

  const rtl = isRTL(answer);
  return (
    <GameFrame kind="words" title={exercise.question || 'رتّب الحروف'}>
      <p className="mb-3 text-sm text-slate text-center" dir="auto">
        {exercise.hint || 'Tap the letters in the correct order.'}
      </p>
      <div key={flash || 'idle'} dir={rtl ? 'rtl' : 'ltr'}
        className={`mb-4 flex min-h-[3.5rem] flex-wrap items-center justify-center gap-2 rounded-xl border-2 border-dashed p-2 ${flash === 'bad' ? 'border-rose-400 bg-rose-50 gb-shake' : flash === 'ok' ? 'border-emerald-500 bg-emerald-50' : 'border-line bg-paper'}`}>
        {letters.map((_, i) => {
          const pid = picked[i];
          return pid != null
            ? <Tile key={i} state={flash === 'bad' ? 'bad' : flash === 'ok' ? 'ok' : 'sel'} onClick={() => tapPiece(pid)} className="gb-pop h-12 w-11 text-2xl">{pieces.find(p => p.id === pid).v}</Tile>
            : <span key={i} className="h-12 w-11 rounded-xl border-2 border-line bg-surface" />;
        })}
      </div>
      <div dir={rtl ? 'rtl' : 'ltr'} className="flex flex-wrap justify-center gap-2">
        {pieces.map(p => {
          const used = picked.includes(p.id);
          return <Tile key={p.id} state={used ? 'used' : 'idle'} disabled={used || flash === 'ok'} onClick={() => tapPiece(p.id)} className="h-12 w-11 text-2xl">{p.v}</Tile>;
        })}
      </div>
      {wrong > 0 && <p className="mt-3 text-center text-xs text-rose-600">✗ {wrong}{uiText(" wrong attempt")}{wrong === 1 ? '' : uiText("s")}</p>}
    </GameFrame>
  );
}

/* ───────────── 2. Sentence Builder ───────────── */
export function SentenceBuilderGame({ exercise, onComplete }) {
  const { t } = useLocale();
  const answer = String(exercise.correct_answer || '').trim();
  const words = useMemo(() => answer.split(/\s+/).filter(Boolean), [answer]);
  const pieces = useMemo(() => shuffleNotSame(words.map((v, id) => ({ id, v })), words.length, p => p.v), [words]);
  const [picked, setPicked] = useState([]);
  const [wrong, setWrong] = useState(0);
  const [flash, setFlash] = useState(null);
  if (words.length < 2) return <GameFrame kind="words" title={exercise.question || 'Build'}><p className="text-sm text-slate">{uiText("Not configured.")}</p></GameFrame>;

  const tapPiece = (id) => {
    if (flash === 'ok') return;
    if (picked.includes(id)) { setPicked(p => p.filter(x => x !== id)); sfx('tap'); return; }
    const next = [...picked, id];
    setPicked(next); sfx('tap');
    if (next.length !== pieces.length) return;
    const built = next.map(pid => pieces.find(p => p.id === pid).v).join(' ');
    if (norm(built) === norm(answer)) {
      setFlash('ok'); sfx('win'); setTimeout(() => onComplete(true), 900);
    } else {
      setFlash('bad'); sfx('bad'); setWrong(w => w + 1);
      setTimeout(() => { setPicked([]); setFlash(null); }, 700);
    }
  };
  const rtl = isRTL(answer);
  return (
    <GameFrame kind="words" title={exercise.question || 'رتب الكلمات'}>
      <p className="mb-3 text-sm text-slate text-center" dir="auto">{exercise.hint || 'Tap the words in the correct order.'}</p>
      <div key={flash || 'idle'} dir={rtl ? 'rtl' : 'ltr'}
        className={`mb-4 flex min-h-[3.5rem] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed p-2 ${flash === 'bad' ? 'border-rose-400 bg-rose-50 gb-shake' : flash === 'ok' ? 'border-emerald-500 bg-emerald-50' : 'border-line bg-paper'}`}>
        {picked.length === 0
          ? <span className="px-2 text-sm text-mute">{t('game.yourSentenceHere')}</span>
          : picked.map((pid, i) => <Tile key={i} state={flash === 'bad' ? 'bad' : flash === 'ok' ? 'ok' : 'sel'} onClick={() => tapPiece(pid)} className="gb-pop px-3 py-2 text-base">{pieces.find(p => p.id === pid).v}</Tile>)}
      </div>
      <div dir={rtl ? 'rtl' : 'ltr'} className="flex flex-wrap justify-center gap-2">
        {pieces.map(p => {
          const used = picked.includes(p.id);
          return <Tile key={p.id} state={used ? 'used' : 'idle'} disabled={used || flash === 'ok'} onClick={() => tapPiece(p.id)} className="px-3 py-2 text-base">{p.v}</Tile>;
        })}
      </div>
      {wrong > 0 && <p className="mt-3 text-center text-xs text-rose-600">✗ {wrong}{uiText(" wrong attempt")}{wrong === 1 ? '' : uiText("s")}</p>}
    </GameFrame>
  );
}

/* ───────────── 3. Word Guess (hangman-style) ───────────── */
const EN_KEYS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const AR_KEYS = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي ة ء'.split(' ');

export function WordGuessGame({ exercise, onComplete }) {
  const answer = String(exercise.correct_answer || '').trim();
  const meta = exercise.metadata || {};
  const lives = clamp(int(meta.lives || 6, 6), 1, 12);
  const [guessed, setGuessed] = useState(new Set());
  const [status, setStatus] = useState('playing'); // playing | solved | lost
  const wrapRef = useRef(null);
  const rtl = isRTL(answer);

  const keys = useMemo(() => {
    const base = rtl ? AR_KEYS : EN_KEYS;
    const seen = new Set(); const out = [];
    const add = (c) => { const k = normLetter(c); if (!seen.has(k)) { seen.add(k); out.push({ k, label: rtl ? c : c.toLocaleUpperCase() }); } };
    base.forEach(add);
    Array.from(answer).filter(isLetter).forEach(add);
    return out;
  }, [answer, rtl]);

  if (!answer) return <GameFrame kind="words" title={exercise.question || 'Guess'}><p className="text-sm text-slate">{uiText("Not configured.")}</p></GameFrame>;

  const chars = Array.from(answer);
  const needed = new Set(chars.filter(isLetter).map(normLetter));
  const wrong = [...guessed].filter(g => !needed.has(g)).length;
  const solved = [...needed].every(k => guessed.has(k));
  const lost = !solved && wrong >= lives;

  if (solved && status === 'playing') { setStatus('solved'); sfx('win'); setTimeout(() => onComplete(true), 1200); }
  if (lost && status === 'playing') { setStatus('lost'); sfx('bad'); setTimeout(() => onComplete(false), 1800); }

  const guess = (k) => {
    if (status !== 'playing' || guessed.has(k)) return;
    const n = new Set(guessed); n.add(k); setGuessed(n);
    const hit = needed.has(k);
    sfx(hit ? 'good' : 'bad');
  };
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (Array.from(e.key).length !== 1 || !isLetter(e.key)) return;
    const k = normLetter(e.key);
    if (keys.some(x => x.k === k)) { e.preventDefault(); guess(k); }
  };

  return (
    <GameFrame kind="words" title={exercise.question || 'خمّن الكلمة'}>
      <div className="mb-3 flex items-center justify-center gap-1.5">
        <span className="text-xs text-slate">{uiText("Hearts:")}</span>
        {Array.from({ length: lives }, (_, i) => <Heart key={i} on={i < lives - wrong} />)}
      </div>
      {exercise.hint && <p className="mb-3 text-center text-sm text-slate" dir="auto">💡 {exercise.hint}</p>}
      <div ref={wrapRef} tabIndex={0} onKeyDown={onKey} className="outline-none">
        <div dir={rtl ? 'rtl' : 'ltr'} className="mb-4 flex flex-wrap justify-center gap-1.5">
          {chars.map((c, i) => {
            if (/\s/.test(c)) return <span key={i} className="w-4" />;
            const shown = !isLetter(c) || guessed.has(normLetter(c)) || lost;
            const missed = lost && !guessed.has(normLetter(c));
            return <span key={i} className={`grid h-11 w-9 place-items-center rounded-lg border-b-4 text-xl font-bold ${
              missed ? 'border-rose-400 bg-rose-50 text-rose-700'
                : shown ? `border-emerald-500 bg-emerald-50 text-emerald-800 ${solved ? 'gb-pop' : ''}`
                  : 'border-line bg-raised text-transparent'}`}>
              {shown ? (rtl ? c : c.toLocaleUpperCase()) : '?'}
            </span>;
          })}
        </div>
        {status === 'lost' ? (
          <p className="text-center text-rose-700 font-bold">{uiText("Out of hearts — the word was ")}<span dir="auto">{answer}</span></p>
        ) : (
          <div dir={rtl ? 'rtl' : 'ltr'} className="flex flex-wrap justify-center gap-1.5">
            {keys.map(({ k, label }) => {
              const done = guessed.has(k);
              return <Tile key={k} disabled={done || status !== 'playing'} onClick={() => guess(k)}
                state={!done ? 'idle' : needed.has(k) ? 'ok' : 'used'} className="h-10 w-9 text-base">{label}</Tile>;
            })}
          </div>
        )}
      </div>
    </GameFrame>
  );
}

/* ───────────── 4. Word Search ───────────── */
export function WordSearchGame({ exercise, onComplete }) {
  const words = arr(exercise.options).filter(nonEmpty).map(String);
  const meta = exercise.metadata || {};
  const size = clamp(int(meta.size || 10, 10), 6, 16);
  const allowReverse = !!meta.allowReverse;
  const data = useMemo(() => buildWordSearch(words, size, 1, allowReverse), [words, size, allowReverse]);
  const [first, setFirst] = useState(null);
  const [found, setFound] = useState(new Set());
  if (!words.length) return <GameFrame kind="words" title={exercise.question || 'Word Search'}><p className="text-sm text-slate">{uiText("Add words in options.")}</p></GameFrame>;

  const tap = (r, c) => {
    if (!first) { setFirst([r, c]); sfx('tap'); return; }
    const a = `${first[0]},${first[1]}`, b = `${r},${c}`;
    let hit = null;
    for (const p of data.placed) {
      if (found.has(p.key)) continue;
      const cells = p.cells.map(([rr, cc]) => `${rr},${cc}`);
      if ((cells[0] === a && cells[cells.length - 1] === b) || (cells[cells.length - 1] === a && cells[0] === b)) { hit = p; break; }
    }
    if (hit) {
      sfx('good');
      const next = new Set(found); next.add(hit.key); setFound(next);
      if (next.size === data.placed.length) { sfx('win'); setTimeout(() => onComplete(true), 800); }
    } else sfx('bad');
    setFirst(null);
  };
  const isFound = (r, c) => data.placed.some(p => found.has(p.key) && p.cells.some(([rr, cc]) => rr === r && cc === c));

  return (
    <GameFrame kind="words" title={exercise.question || 'ابحث في الشبكة'}>
      <div className="mb-3 flex flex-wrap justify-center gap-1.5" dir="auto">
        {words.map(w => {
          const p = data.placed.find(x => x.word === w);
          const isF = p && found.has(p.key);
          return <span key={w} className={`rounded-full px-2 py-0.5 text-xs font-bold ${isF ? 'bg-emerald-100 text-emerald-800 line-through' : 'bg-raised text-ink'}`}>{w}</span>;
        })}
      </div>
      <div className="mx-auto inline-block rounded-xl border-2 border-line bg-surface p-1" dir={data.rtl ? 'rtl' : 'ltr'}>
        {data.grid.map((row, r) => (
          <div key={r} className="flex">
            {row.map((ch, c) => {
              const f = isFound(r, c);
              const isFirst = first && first[0] === r && first[1] === c;
              return <button key={c} type="button" onClick={() => tap(r, c)}
                className={`grid h-7 w-7 place-items-center text-xs font-bold ${f ? 'bg-emerald-100 text-emerald-800' : isFirst ? 'bg-sky-200 text-sky-900' : 'hover:bg-raised'}`}>{ch}</button>;
            })}
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-slate">{uiText("Tap first letter, then last letter of each word")}</p>
    </GameFrame>
  );
}

/* ───────────── 5. Crossword ───────────── */
export function CrosswordGame({ exercise, onComplete }) {
  const { t } = useLocale();
  const entries = arr(exercise.options).filter(e => e && e.answer);
  const data = useMemo(() => buildCrossword(entries), [entries]);
  const [grid, setGrid] = useState({});
  const [reveal, setReveal] = useState(false);
  const [wrong, setWrong] = useState(0);
  if (entries.length < 2) return <GameFrame kind="words" title={exercise.question || 'Crossword'}><p className="text-sm text-slate">{uiText("Need 2+ entries in options.")}</p></GameFrame>;
  if (!data.words.length) return <GameFrame kind="words" title={t('game.crossword')}><p className="text-sm text-slate">{t('game.wordsCantCross')}</p></GameFrame>;

  const fill = (r, c) => {
    const want = data.cells[`${r},${c}`]?.letter;
    const got = grid[`${r},${c}`];
    if (!got) return null;
    if (norm(got) === norm(want)) return 'ok';
    return reveal ? 'miss' : 'bad';
  };
  const check = () => {
    let good = 0, total = 0;
    for (const [k, v] of Object.entries(data.cells)) { total++; if (norm(grid[k] || '') === norm(v.letter)) good++; }
    if (good === total) { sfx('win'); setTimeout(() => onComplete(true), 800); return; }
    const w = wrong + 1; setWrong(w);
    sfx('bad');
    if (w >= 3) { setReveal(true); setTimeout(() => onComplete(false), 2000); }
  };

  return (
    <GameFrame kind="words" title={exercise.question || 'الكلمات المتقاطعة'}>
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="inline-block rounded-xl border-2 border-line bg-surface p-1 mx-auto" dir="ltr">
          {Array.from({ length: data.rows }, (_, r) => (
            <div key={r} className="flex">
              {Array.from({ length: data.cols }, (_, c) => {
                const cell = data.cells[`${r},${c}`];
                if (!cell) return <div key={c} className="h-7 w-7" />;
                const st = fill(r, c);
                const cls = st === 'ok' ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                  : st === 'bad' ? 'bg-rose-50 border-rose-300 text-rose-900'
                    : st === 'miss' ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-surface border-line text-ink';
                return (
                  <div key={c} className="relative h-7 w-7 border">
                    <input type="text" maxLength={1} value={grid[`${r},${c}`] || ''}
                      onChange={e => setGrid(g => ({ ...g, [`${r},${c}`]: e.target.value.slice(-1).toUpperCase() }))}
                      className={`h-full w-full text-center text-xs font-bold uppercase outline-none ${cls}`} />
                    {cell.num ? <span className="absolute -left-0.5 -top-0.5 text-[7px] font-bold text-slate">{cell.num}</span> : null}
                    {st === 'miss' && <span className="absolute inset-0 grid place-items-center text-[9px] text-amber-700">{cell.letter}</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex-1 space-y-3 text-xs">
          <div>
            <div className="mb-1 font-bold uppercase text-slate">{t('game.across')}</div>
            {data.words.filter(w => w.d === 0).map(w => (
              <div key={w.num} className="flex gap-2"><span className="w-5 font-bold text-slate">{w.num}</span><span dir="auto">{w.clue || `${w.len} letters`}</span></div>
            ))}
          </div>
          <div>
            <div className="mb-1 font-bold uppercase text-slate">{t('game.down')}</div>
            {data.words.filter(w => w.d === 1).map(w => (
              <div key={w.num} className="flex gap-2"><span className="w-5 font-bold text-slate">{w.num}</span><span dir="auto">{w.clue || `${w.len} letters`}</span></div>
            ))}
          </div>
        </div>
      </div>
      {!reveal && <div className="mt-4 text-center"><PrimaryBtn theme={themeOf('custom.crossword')} onClick={check}>{t('game.checkAnswers')}</PrimaryBtn></div>}
      {wrong > 0 && <p className="mt-2 text-center text-xs text-rose-600">✗ {wrong}{uiText(" wrong attempt")}{wrong === 1 ? '' : uiText("s")}</p>}
    </GameFrame>
  );
}

/* ───────────── 6. Spin the Wheel (ungraded) ───────────── */
export function SpinWheelGame({ exercise, onComplete }) {
  const segments = arr(exercise.options).filter(nonEmpty).map(String);
  const meta = exercise.metadata || {};
  const removeAfter = !!meta.removeAfterSpin;
  const [removed, setRemoved] = useState(new Set());
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState(null);
  const timers = useTimers();

  const active = useMemo(() => segments.map((s, i) => ({ s, i })).filter(x => !removed.has(x.i)), [segments, removed]);
  if (segments.length < 2) return <GameFrame kind="class" title={exercise.question || 'Wheel'}><p className="text-sm text-slate">{uiText("Need 2+ segments in options.")}</p></GameFrame>;

  const spin = () => {
    if (spinning || !active.length) return;
    setSpinning(true); setPicked(null);
    const pickIdx = Math.floor(Math.random() * active.length);
    const segAngle = 360 / active.length;
    const target = 360 - (pickIdx * segAngle + segAngle / 2);
    setRotation(r => r + 360 * 4 + target);
    timers.set(() => {
      setPicked(active[pickIdx]);
      setSpinning(false);
      sfx('win');
      if (removeAfter) setRemoved(prev => new Set(prev).add(active[pickIdx].i));
      setTimeout(() => onComplete(true), 1200);
    }, 4200);
  };
  const size = 280; const cx = size / 2; const cy = size / 2; const r = size / 2 - 8;
  const n = active.length || 1;
  const arc = (i) => {
    const a0 = (i * 360 / n - 90) * Math.PI / 180;
    const a1 = ((i + 1) * 360 / n - 90) * Math.PI / 180;
    return `M ${cx} ${cy} L ${cx + r * Math.cos(a0)} ${cy + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)} Z`;
  };

  return (
    <GameFrame kind="class" title={exercise.question || 'دوّار'}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative" style={{ width: size, height: size }}>
          <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0"
            style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? 'transform 4s cubic-bezier(.2,.7,.1,1)' : 'none' }}>
            {active.map((x, i) => <path key={i} d={arc(i)} fill={PALETTE[x.i % PALETTE.length]} stroke="#fff" strokeWidth="2" />)}
            {active.map((x, i) => {
              const a = ((i + 0.5) * 360 / n - 90) * Math.PI / 180;
              return <text key={`t${i}`} x={cx + r * 0.65 * Math.cos(a)} y={cy + r * 0.65 * Math.sin(a)}
                textAnchor="middle" dominantBaseline="middle" fontSize="11" fontWeight="700" fill="#fff">
                {String(x.s).slice(0, 14)}</text>;
            })}
          </svg>
          <div className="absolute left-1/2 top-0 -translate-x-1/2" style={{ zIndex: 2 }}>
            <div style={{ width: 0, height: 0, borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderTop: '20px solid #0f172a' }} />
          </div>
        </div>
        {picked && !spinning
          ? <div className="gb-pop rounded-xl bg-amber-50 px-6 py-3 text-center"><div className="text-xl font-bold text-amber-900" dir="auto">{picked.s}</div></div>
          : <PrimaryBtn theme={themeOf('custom.spinWheel')} onClick={spin} disabled={spinning || !active.length}>{spinning ? uiText("Spinning…") : active.length ? uiText("Spin") : uiText("Done")}</PrimaryBtn>}
      </div>
    </GameFrame>
  );
}
