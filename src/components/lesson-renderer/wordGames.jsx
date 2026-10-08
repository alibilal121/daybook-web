import { uiText } from "../../lib/uiText.js";
// wordGames.jsx — typing, word bank, marking, scramble and guessing games.
import React, { useMemo, useRef, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import {
  GameShell, Empty, Tile, PrimaryBtn, GhostBtn, Stat, Hint, Heart, Media,
  makeGame, useResult, useTimers, useDragDrop, themeOf, sfx,
  arr, nonEmpty, int, clamp, isRTL, isLetter, norm, normLetter, parseBlanks, tokenizeMarks, shuffle, shuffleNotSame,
} from './gameKit';

const blankInput = (state, theme) => ({
  idle: `border-dashed border-line bg-paper ${theme.focus} focus:border-solid focus:bg-surface`,
  ok: 'border-emerald-500 bg-emerald-50 text-emerald-800',
  bad: 'border-rose-500 bg-rose-50 text-rose-800',
  miss: 'border-amber-400 bg-amber-50 text-amber-900',
}[state]);

export const FillBlanksBlock = makeGame(function FillBlanks({ props, onAnswer, locked, replay }) {
  const { t } = useLocale();
  const type = 'custom.fillBlanks'; const theme = themeOf(type);
  const parts = useMemo(() => parseBlanks(props.text), [props.text]);
  const blanks = parts.filter((x) => x.blank);
  const [vals, setVals] = useState({});
  const [reveal, setReveal] = useState(false);
  const { result, finish } = useResult(onAnswer);
  const strict = !!props.caseSensitive;
  if (!blanks.length) return <Empty type={type} text="Wrap words in *stars* to create blanks." />;
  const isOk = (b) => b.answers.some((a) => norm(a, strict) === norm(vals[b.i], strict));
  const filled = blanks.filter((b) => nonEmpty(vals[b.i])).length;
  const check = () => finish(blanks.filter(isOk).length, blanks.length);
  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<Stat label={t('game.filled')}>{filled}/{blanks.length}</Stat>}
      footer={!locked && (<><PrimaryBtn theme={theme} disabled={!filled} onClick={check}>{t('game.checkAnswers')}</PrimaryBtn><span className="text-sm text-slate">{t('game.typeMissing')}</span></>)}>
      <p dir="auto" className="whitespace-pre-wrap text-lg leading-[2.6]">
        {parts.map((x, k) => {
          if (!x.blank) return <span key={k}>{x.text}</span>;
          let state = 'idle';
          if (result) state = isOk(x) ? 'ok' : reveal ? 'miss' : 'bad';
          const shown = state === 'miss' ? x.answers[0] : (vals[x.i] || '');
          return <input key={k} aria-label={`Blank ${x.i + 1}`} value={shown} disabled={locked || !!result}
            onChange={(e) => setVals((v) => ({ ...v, [x.i]: e.target.value }))}
            onKeyDown={(e) => { if (e.key === 'Enter' && filled && !result) check(); }}
            dir="auto" autoComplete="off" autoCapitalize="off" spellCheck={false}
            style={{ width: `${Math.max(5, x.width + 2)}ch` }}
            className={`mx-1 inline-block rounded-lg border-2 px-2 py-0.5 text-center align-baseline font-semibold outline-none transition-colors ${blankInput(state, theme)}`} />;
        })}
      </p>
    </GameShell>
  );
}, 'FillBlanksBlock');

export const DragWordsBlock = makeGame(function DragWords({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.dragWords'; const theme = themeOf(type);
  const parts = useMemo(() => parseBlanks(props.text), [props.text]);
  const blanks = parts.filter((x) => x.blank);
  const chips = useMemo(() => shuffle([...blanks.map((b) => b.answers[0]), ...arr(props.extraWords).filter(nonEmpty)].map((w, id) => ({ id, w })), seed), [parts, props.extraWords, seed]);
  const byId = useMemo(() => Object.fromEntries(chips.map((c) => [c.id, c])), [chips]);
  const [placed, setPlaced] = useState({});
  const [active, setActive] = useState(null);
  const [reveal, setReveal] = useState(false);
  const { result, finish } = useResult(onAnswer);
  const frozen = locked || !!result;
  const put = (bi, cid) => { setPlaced((p) => { const n = { ...p }; Object.keys(n).forEach((k) => { if (n[k] === cid) delete n[k]; }); n[bi] = cid; return n; }); setActive(null); sfx('tap'); };
  const tapChip = (cid) => { if (frozen) return; const target = active != null ? active : blanks.find((b) => placed[b.i] == null)?.i; if (target != null) put(target, cid); };
  const tapBlank = (bi) => { if (frozen) return; if (placed[bi] != null) { setPlaced((p) => { const n = { ...p }; delete n[bi]; return n; }); sfx('tap'); } else setActive((a) => (a === bi ? null : bi)); };
  const dd = useDragDrop({ theme, onTap: tapChip, onDrop: (cid, t) => { if (!frozen && t != null && t !== 'bank') put(Number(t), cid); } });
  if (!blanks.length) return <Empty type={type} text="Wrap words in *stars* to create gaps." />;
  const used = new Set(Object.values(placed));
  const isOk = (b) => placed[b.i] != null && b.answers.some((a) => norm(a) === norm(byId[placed[b.i]]?.w));
  const full = blanks.every((b) => placed[b.i] != null);
  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<Stat label={t('game.placed')}>{used.size}/{blanks.length}</Stat>}
      footer={!locked && (<><PrimaryBtn theme={theme} disabled={!full} onClick={() => finish(blanks.filter(isOk).length, blanks.length)}>{t('game.checkAnswers')}</PrimaryBtn><span className="text-sm text-slate">{t('game.dragWordGap')}</span></>)}>
      {dd.ghost}
      <p dir="auto" className="whitespace-pre-wrap text-lg leading-[2.8]">
        {parts.map((x, k) => {
          if (!x.blank) return <span key={k}>{x.text}</span>;
          const cid = placed[x.i];
          let state = cid != null ? 'sel' : 'idle';
          if (result) state = isOk(x) ? 'ok' : reveal ? 'miss' : 'bad';
          const label = result && reveal && !isOk(x) ? x.answers[0] : cid != null ? byId[cid]?.w : '';
          const hot = active === x.i || dd.over === String(x.i);
          return <Tile key={k} theme={theme} state={state} data-drop={x.i} disabled={frozen} onClick={() => tapBlank(x.i)}
            className={`mx-1 inline-flex min-h-[2.2rem] items-center justify-center px-3 py-0 align-middle ${!label ? 'border-dashed' : ''} ${hot ? 'ring-4 ring-offset-1' : ''}`}
            style={{ minWidth: `${Math.max(5, x.width + 2)}ch` }}>{label || '\u00a0'}</Tile>;
        })}
      </p>
      <div data-drop="bank" className={`mt-4 flex min-h-[3.5rem] flex-wrap gap-2 rounded-xl p-3 ${theme.soft}`} dir="auto">
        {chips.map((c) => <Tile key={c.id} theme={theme} state={used.has(c.id) ? 'used' : 'idle'} disabled={frozen || used.has(c.id)}
          className="touch-none px-3 py-1.5 text-base" onPointerDown={(e) => !frozen && !used.has(c.id) && dd.start(e, c.id, c.w)}
          onClick={(e) => { if (e.detail === 0) tapChip(c.id); }}>{c.w}</Tile>)}
      </div>
    </GameShell>
  );
}, 'DragWordsBlock');

export const MarkWordsBlock = makeGame(function MarkWords({ props, onAnswer, locked, replay }) {
  const { t } = useLocale();
  const type = 'custom.markWords'; const theme = themeOf(type);
  const toks = useMemo(() => tokenizeMarks(props.text), [props.text]);
  const targets = toks.filter((t) => t.target).length;
  const [sel, setSel] = useState(() => new Set());
  const { result, finish } = useResult(onAnswer);
  if (!targets) return <Empty type={type} text="Wrap the correct words in *stars*." />;
  const toggle = (k) => { if (result || locked) return; sfx('tap'); setSel((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; }); };
  const check = () => { let good = 0; let bad = 0; toks.forEach((t, k) => { if (sel.has(k)) { if (t.target) good += 1; else bad += 1; } }); finish(Math.max(0, good - bad), targets, { note: bad ? `${bad} extra word${bad > 1 ? 's' : ''} tapped` : '' }); };
  const cls = (t, k) => { const on = sel.has(k); if (!result) return on ? `${theme.mark} ring-2 font-semibold` : 'hover:bg-raised'; if (on && t.target) return 'bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500 font-semibold'; if (on) return 'bg-rose-100 text-rose-900 ring-2 ring-rose-400 line-through'; if (t.target) return 'bg-amber-100 text-amber-900 underline decoration-amber-500 decoration-2 underline-offset-4'; return 'opacity-60'; };
  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay} stats={<Stat label={t('game.selected')}>{sel.size}</Stat>}
      footer={!locked && (<><PrimaryBtn theme={theme} disabled={!sel.size} onClick={check}>{t('game.checkAnswers')}</PrimaryBtn><span className="text-sm text-slate">{t('game.tapToUnselect')}</span></>)}>
      {props.instruction ? <p dir="auto" className={`mb-3 inline-block rounded-lg px-3 py-1 text-sm font-semibold ${theme.soft} ${theme.text}`}>{props.instruction}</p> : null}
      <p dir="auto" className="whitespace-pre-wrap text-lg leading-[2.3]">
        {toks.map((t, k) => {
          if (t.space) return <React.Fragment key={k}>{t.space}</React.Fragment>;
          if (t.punct) return <span key={k}>{t.w}</span>;
          return <button key={k} type="button" onClick={() => toggle(k)} disabled={locked || !!result} aria-pressed={sel.has(k)} className={`rounded-md px-1 py-0.5 outline-none transition-colors focus-visible:ring-2 ${cls(t, k)}`}>{t.w}</button>;
        })}
      </p>
    </GameShell>
  );
}, 'MarkWordsBlock');

export const TypeAnswerBlock = makeGame(function TypeAnswer({ props, onAnswer, locked, replay }) {
  const { t } = useLocale();
  const type = 'custom.typeAnswer'; const theme = themeOf(type);
  const answers = arr(props.answers).filter(nonEmpty);
  const [val, setVal] = useState('');
  const [hint, setHint] = useState(false);
  const [shake, setShake] = useState(0);
  const { result, finish } = useResult(onAnswer);
  if (!nonEmpty(props.question) || !answers.length) return <Empty type={type} />;
  const strict = !!props.caseSensitive;
  const ok = answers.some((a) => norm(a, strict) === norm(val, strict));
  const check = () => { if (!nonEmpty(val) || result) return; if (!ok) setShake((s) => s + 1); finish(ok ? 1 : 0, 1, { note: ok ? '' : `Correct: ${answers[0]}` }); };
  const state = !result ? 'idle' : ok ? 'ok' : 'bad';
  return (
    <GameShell type={type} title={props.question} result={result} onRetry={replay}
      footer={!locked && (<><PrimaryBtn theme={theme} disabled={!nonEmpty(val)} onClick={check}>{t('game.checkAnswer')}</PrimaryBtn>{nonEmpty(props.hint) && <GhostBtn onClick={() => setHint(true)} disabled={hint}>{t('game.showHint')}</GhostBtn>}</>)}>
      {nonEmpty(props.imageUrl) && <div className="mb-4 flex justify-center"><Media v={props.imageUrl} className="max-h-60" /></div>}
      <p dir="auto" className="mb-4 text-xl font-bold">{props.question}</p>
      <div key={shake} className={shake ? 'gb-shake' : ''}>
        <input value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') check(); }} disabled={locked || !!result} dir="auto" autoComplete="off" spellCheck={false} placeholder={t('game.typeYourAnswer')} aria-label={t('game.yourAnswer')}
          className={`w-full rounded-xl border-2 px-4 py-3 text-lg font-semibold outline-none ${blankInput(state, theme)}`} />
      </div>
      {hint && !result ? <p dir="auto" className="gb-pop mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">💡 {props.hint}</p> : null}
    </GameShell>
  );
}, 'TypeAnswerBlock');

function splitUnits(text, unit) { const s = String(text || '').trim(); return unit === 'word' ? s.split(/\s+/).filter(Boolean) : Array.from(s.replace(/\s+/g, '')); }
function ScrambleRounds({ type, unit, title, rounds, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const theme = themeOf(type);
  const [ri, setRi] = useState(0);
  const [picked, setPicked] = useState([]);
  const [status, setStatus] = useState(null);
  const [shake, setShake] = useState(0);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const timers = useTimers();
  const { result, finish } = useResult(onAnswer);
  const cur = rounds[ri];
  const target = useMemo(() => (cur ? splitUnits(cur.answer, unit) : []), [cur, unit]);
  const pieces = useMemo(() => shuffleNotSame(target.map((v, id) => ({ id, v })), seed + ri * 7919, (p) => norm(p.v)), [target, seed, ri]);
  if (!rounds.length) return <Empty type={type} />;
  const joiner = unit === 'word' ? ' ' : '';
  const rtl = isRTL(cur.answer);
  const busy = !!status || locked || !!result;
  const advance = (newScore) => { timers.set(() => { if (ri + 1 >= rounds.length) finish(newScore, rounds.length, { note: mistakes ? `${mistakes} wrong attempt${mistakes > 1 ? 's' : ''}` : '' }); else { setRi(ri + 1); setPicked([]); setStatus(null); } }, status === 'skip' ? 1500 : 950); };
  const tapPiece = (id) => { if (busy || picked.includes(id)) return; const next = [...picked, id]; setPicked(next); sfx('tap'); if (next.length !== pieces.length) return; const built = next.map((pid) => pieces.find((p) => p.id === pid).v).join(joiner); if (norm(built) === norm(target.join(joiner))) { setStatus('ok'); sfx('good'); const s = score + 1; setScore(s); advance(s); } else { setStatus('bad'); setShake((k) => k + 1); setMistakes((m) => m + 1); sfx('bad'); timers.set(() => { setPicked([]); setStatus(null); }, 700); } };
  const unpick = (idx) => { if (!busy) { setPicked((p) => p.filter((_, i) => i !== idx)); sfx('tap'); } };
  const skip = () => { if (busy) return; setPicked(pieces.slice().sort((a, b) => a.id - b.id).map((p) => p.id)); setStatus('skip'); sfx('bad'); timers.set(() => { if (ri + 1 >= rounds.length) finish(score, rounds.length); else { setRi(ri + 1); setPicked([]); setStatus(null); } }, 1500); };
  const slotState = status === 'ok' ? 'ok' : status === 'bad' ? 'bad' : status === 'skip' ? 'miss' : 'sel';
  const letterMode = unit !== 'word';
  return (
    <GameShell type={type} title={title} result={result} onRetry={replay}
      stats={<><Stat label={t('game.round')}>{ri + 1}/{rounds.length}</Stat><Stat label={t('game.score')}>★ {score}</Stat></>}
      footer={!locked && (<><GhostBtn onClick={() => !busy && setPicked([])} disabled={busy || !picked.length}>{t('common.clear')}</GhostBtn><GhostBtn onClick={skip} disabled={busy}>{t('common.skip')}</GhostBtn><span className="text-sm text-slate">{t('game.tapInOrder', { kind: letterMode ? t('game.letters') : t('game.words') })}</span></>)}>
      {nonEmpty(cur.hint) ? <p dir="auto" className="mb-4 text-base text-slate">💡 {cur.hint}</p> : null}
      <div key={`${ri}-${shake}`} dir={rtl ? 'rtl' : 'ltr'} className={`mb-5 flex min-h-[3.5rem] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-line p-2 ${status === 'bad' ? 'gb-shake' : ''}`}>
        {letterMode ? target.map((_, i) => { const pid = picked[i]; return pid != null ? <Tile key={i} theme={theme} state={slotState} onClick={() => unpick(i)} disabled={busy} className="gb-pop h-12 w-11 text-2xl">{pieces.find((p) => p.id === pid).v}</Tile> : <span key={i} className="h-12 w-11 rounded-xl border-2 border-line bg-paper" />; }) : picked.length ? picked.map((pid, i) => <Tile key={`${pid}-${i}`} theme={theme} state={slotState} onClick={() => unpick(i)} disabled={busy} className="gb-pop px-3 py-2 text-lg">{pieces.find((p) => p.id === pid).v}</Tile>) : <span className="px-2 text-sm text-mute">{t('game.yourSentenceHere')}</span>}
      </div>
      <div dir={rtl ? 'rtl' : 'ltr'} className="flex flex-wrap justify-center gap-2">
        {pieces.map((p) => { const used = picked.includes(p.id); return <Tile key={p.id} theme={theme} state={used ? 'used' : 'idle'} disabled={busy || used} onClick={() => tapPiece(p.id)} className={letterMode ? 'h-12 w-11 text-2xl' : 'px-3 py-2 text-lg'}>{p.v}</Tile>; })}
      </div>
    </GameShell>
  );
}
export const UnscrambleBlock = makeGame(function Unscramble({ props, ...rest }) {
  const rounds = arr(props.words).filter((w) => w && nonEmpty(w.word) && splitUnits(w.word, 'letter').length > 1).map((w) => ({ answer: w.word, hint: w.hint }));
  return <ScrambleRounds type="custom.unscramble" unit="letter" title={props.title} rounds={rounds} {...rest} />;
}, 'UnscrambleBlock');
export const SentenceBuilderBlock = makeGame(function SentenceBuilder({ props, ...rest }) {
  const rounds = arr(props.sentences).filter((s) => s && nonEmpty(s.text) && splitUnits(s.text, 'word').length > 1).map((s) => ({ answer: s.text, hint: s.hint }));
  return <ScrambleRounds type="custom.sentenceBuilder" unit="word" title={props.title} rounds={rounds} {...rest} />;
}, 'SentenceBuilderBlock');

const EN_KEYS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const AR_KEYS = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي ة ء'.split(' ');
function buildKeyboard(word) {
  const base = isRTL(word) ? AR_KEYS : EN_KEYS;
  const keys = []; const seen = new Set();
  const add = (c) => { const k = normLetter(c); if (!seen.has(k)) { seen.add(k); keys.push({ k, label: isRTL(c) ? c : c.toLocaleUpperCase() }); } };
  base.forEach(add); Array.from(word).filter(isLetter).forEach(add);
  return keys;
}
export const WordGuessBlock = makeGame(function WordGuess({ props, onAnswer, locked, replay }) {
  const { t } = useLocale();
  const type = 'custom.wordGuess'; const theme = themeOf(type);
  const words = arr(props.words).filter((w) => w && nonEmpty(w.word));
  const lives = clamp(int(props.lives, 6), 1, 12);
  const [ri, setRi] = useState(0);
  const [guessed, setGuessed] = useState(() => new Set());
  const [score, setScore] = useState(0);
  const { result, finish } = useResult(onAnswer);
  const wrapRef = useRef(null);
  const word = words[ri] ? words[ri].word.trim() : '';
  const keys = useMemo(() => buildKeyboard(word), [word]);
  if (!words.length) return <Empty type={type} />;
  const chars = Array.from(word);
  const needed = new Set(chars.filter(isLetter).map(normLetter));
  const wrong = [...guessed].filter((g) => !needed.has(g)).length;
  const solved = [...needed].every((k) => guessed.has(k));
  const lost = !solved && wrong >= lives;
  const over = solved || lost;
  const rtl = isRTL(word);
  const guess = (k) => { if (guessed.has(k) || over || locked || result) return; const n = new Set(guessed); n.add(k); setGuessed(n); const hit = needed.has(k); const nowSolved = [...needed].every((x) => n.has(x)); const nowLost = !hit && [...n].filter((g) => !needed.has(g)).length >= lives; sfx(nowSolved ? 'win' : nowLost ? 'bad' : hit ? 'good' : 'bad'); };
  const next = () => { const s = score + (solved ? 1 : 0); if (ri + 1 >= words.length) finish(s, words.length); else { setScore(s); setRi(ri + 1); setGuessed(new Set()); wrapRef.current?.focus(); } };
  const onKey = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Enter' && over && !result) { next(); return; } if (Array.from(e.key).length !== 1 || !isLetter(e.key)) return; const k = normLetter(e.key); if (keys.some((x) => x.k === k)) { e.preventDefault(); guess(k); } };
  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      stats={<><Stat label={t('game.word')}>{ri + 1}/{words.length}</Stat><span className="flex items-center">{Array.from({ length: lives }, (_, i) => <Heart key={i} on={i < lives - wrong} />)}</span></>}>
      <div ref={wrapRef} tabIndex={0} onKeyDown={onKey} className="outline-none">
        {nonEmpty(words[ri].hint) ? <p dir="auto" className="mb-4 text-center text-base text-slate">💡 {words[ri].hint}</p> : null}
        <div dir={rtl ? 'rtl' : 'ltr'} className="mb-5 flex flex-wrap justify-center gap-1.5" aria-live="polite">
          {chars.map((c, i) => { if (/\s/.test(c)) return <span key={i} className="w-4" />; const shown = !isLetter(c) || guessed.has(normLetter(c)) || lost; const missed = lost && !guessed.has(normLetter(c)); return <span key={i} className={`grid h-12 w-10 place-items-center rounded-lg border-b-4 text-2xl font-bold ${missed ? 'border-rose-400 bg-rose-50 text-rose-700' : shown ? `border-emerald-500 bg-emerald-50 text-emerald-800 ${solved ? 'gb-pop' : ''}` : 'border-line bg-raised text-transparent'}`}>{shown ? (rtl ? c : c.toLocaleUpperCase()) : '?'}</span>; })}
        </div>
        {over ? <div className="gb-pop flex flex-wrap items-center justify-center gap-3 rounded-xl bg-paper p-4"><span className={`text-lg font-bold ${solved ? 'text-emerald-700' : 'text-rose-700'}`}>{solved ? uiText("You got it!") : uiText("Out of hearts")}</span>{!result && !locked && <PrimaryBtn theme={theme} onClick={next}>{ri + 1 >= words.length ? uiText("See results") : uiText("Next word")}</PrimaryBtn>}</div> : <div dir={rtl ? 'rtl' : 'ltr'} className="flex flex-wrap justify-center gap-1.5">{keys.map(({ k, label }) => { const done = guessed.has(k); return <Tile key={k} theme={theme} disabled={done || locked} onClick={() => guess(k)} state={!done ? 'idle' : needed.has(k) ? 'ok' : 'used'} className="h-11 w-10 text-lg">{label}</Tile>; })}</div>}
      </div>
    </GameShell>
  );
}, 'WordGuessBlock');
