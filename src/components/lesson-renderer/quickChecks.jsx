import { uiText } from "../../lib/uiText.js";
import { recordingUrl } from '../../lib/optionAudio';
import { useRecordedAudio } from '../lesson/useRecordedAudio';
import { tOr } from '../../lib/tOr';
// quickChecks.jsx — picture choice, slider estimate, listen-and-choose.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import {
  GameShell, Empty, Tile, PrimaryBtn, GhostBtn, Stat, Media,
  makeGame, useResult, sfx, shuffle, themeOf,
  arr, nonEmpty, int, clamp, num, isImageUrl,
} from './gameKit';

/* ───────────── Picture Quiz ───────────── */
export const ImageChoiceBlock = makeGame(function ImageChoice({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.imageChoice'; const theme = themeOf(type);
  const options = arr(props.options).filter(o => o && (nonEmpty(o.imageUrl) || nonEmpty(o.label)));
  const [picked, setPicked] = useState(null);
  const [reveal, setReveal] = useState(false);
  const { result, finish } = useResult(onAnswer);
  const ordered = useMemo(() => {
    const items = options.map((o, i) => ({ img: o.imageUrl, label: o.label, origIdx: i }));
    return shuffle(items, seed);
  }, [options, seed]);
  if (!nonEmpty(props.question) || options.length < 2) return <Empty type={type} text="Add 2+ pictures and a question." />;
  const correctIdx = 0;
  const isCorrect = (i) => ordered[i].origIdx === correctIdx;
  const choose = (i) => {
    if (result || locked || picked != null) return;
    setPicked(i);
    const ok = isCorrect(i);
    sfx(ok ? 'good' : 'bad');
    finish(ok ? 1 : 0, 1);
  };
  const cls = (i) => {
    if (result) {
      if (isCorrect(i)) return 'border-emerald-500 ring-4 ring-emerald-200';
      if (picked === i) return 'border-rose-500 ring-4 ring-rose-200';
      return 'opacity-40 border-line';
    }
    return picked === i ? 'border-sky-500 ring-4 ring-sky-200' : 'border-line hover:border-line';
  };
  return (
    <GameShell type={type} title={props.question} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<Stat label={t('game.pictures')}>{options.length}</Stat>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ordered.map((o, i) => (
          <button key={i} type="button" disabled={locked || !!result}
            onClick={() => choose(i)} aria-label={o.label || `Picture ${i + 1}`}
            className={`group relative overflow-hidden rounded-xl border-2 bg-surface p-2 outline-none transition ${cls(i)} focus-visible:ring-4 ${theme.ring}`}>
            <div className="aspect-square overflow-hidden rounded-lg bg-paper">
              {isImageUrl(o.img)
                ? <img src={o.img} alt={o.label || ''} className="h-full w-full object-contain" draggable={false} />
                : <div className="grid h-full w-full place-items-center p-3 text-center text-sm" dir="auto">{o.img || o.label}</div>}
            </div>
            {o.label && <div className="mt-2 truncate text-xs font-semibold text-ink" dir="auto">{o.label}</div>}
            {result && isCorrect(i) && <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-emerald-600 text-sm text-white">✓</span>}
            {result && picked === i && !isCorrect(i) && <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-rose-600 text-sm text-white">✗</span>}
          </button>
        ))}
      </div>
    </GameShell>
  );
}, 'ImageChoiceBlock');

/* ───────────── Guess the Number (slider) ───────────── */
export const EstimateBlock = makeGame(function Estimate({ props, onAnswer, locked, replay }) {
  const { t } = useLocale();
  const type = 'custom.estimate'; const theme = themeOf(type);
  const min = num(props.min, 0); const max = num(props.max, 100);
  const step = Math.max(0.0001, num(props.step, 1));
  const answer = num(props.answer, (min + max) / 2);
  const tol = Math.max(0, num(props.tolerance, 0));
  const [val, setVal] = useState((min + max) / 2);
  const { result, finish } = useResult(onAnswer);
  if (!nonEmpty(props.question)) return <Empty type={type} />;
  const ok = Math.abs(val - answer) <= tol;
  const submit = () => {
    if (result) return;
    sfx(ok ? 'good' : 'bad');
    finish(ok ? 1 : 0, 1, { note: ok ? '' : `Correct answer: ${answer}${props.unit ? ' ' + props.unit : ''}` });
  };
  const pct = ((val - min) / (max - min)) * 100;
  const guessPct = ((answer - min) / (max - min)) * 100;
  return (
    <GameShell type={type} title={props.question} result={result} onRetry={replay}
      footer={!locked && !result && (
        <PrimaryBtn theme={theme} onClick={submit}>{t('lesson.lockInGuess')}</PrimaryBtn>
      )}>
      <div className="py-6 text-center">
        <div className="mb-6 text-6xl font-bold tabular-nums text-ink">
          {Number.isInteger(val) ? val : val.toFixed(1)}
          {props.unit && <span className="ml-2 text-2xl text-slate">{props.unit}</span>}
        </div>
        <div className="relative px-4">
          <input type="range" min={min} max={max} step={step} value={val}
            disabled={locked || !!result}
            onChange={(e) => setVal(parseFloat(e.target.value))}
            aria-label={t('game.yourEstimate')}
            className="gb-range w-full cursor-pointer accent-sky-600" />
          {/* Correct answer marker shown after answering */}
          {result && (
            <div className="absolute -top-1 h-6 w-0.5 bg-emerald-600" style={{ left: `calc(${guessPct}% - 1px + 1rem)` }} />
          )}
        </div>
        <div className="mt-2 flex justify-between px-4 text-xs tabular-nums text-slate">
          <span>{min}{props.unit && ' ' + props.unit}</span>
          <span>{max}{props.unit && ' ' + props.unit}</span>
        </div>
        {result && (
          <div className={`mt-6 rounded-xl p-4 text-base ${ok ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900'}`}>
            <div className="font-bold">{ok ? uiText("Correct!") : uiText("Not quite")}</div>
            <div className="mt-1 text-sm">{uiText("Answer: ")}<strong>{answer}{props.unit && ' ' + props.unit}</strong></div>
            {tol > 0 && <div className="mt-0.5 text-xs opacity-80">±{tol}{uiText(" was allowed")}</div>}
          </div>
        )}
      </div>
    </GameShell>
  );
}, 'EstimateBlock');

/* ───────────── Listen and Choose ───────────── */
export const ListenChooseBlock = makeGame(function ListenChoose({ props, onAnswer, locked, replay, seed }) {
  const { t, lang } = useLocale();
  const type = 'custom.listenChoose'; const theme = themeOf(type);
  const opts = arr(props.options).filter(nonEmpty);
  const [picked, setPicked] = useState(null);
  const recordings = useRecordedAudio(seed);
  const playing = recordings.playing;
  const [heard, setHeard] = useState(false);
  useEffect(() => setHeard(false), [seed, props.audioUrl]);
  const [reveal, setReveal] = useState(false);
  const { result, finish } = useResult(onAnswer);
  const ordered = useMemo(() => opts.map((t, i) => ({ text: t, origIdx: i })).length
    ? shuffle(opts.map((t, i) => ({ text: t, origIdx: i })), seed)
    : [], [opts, seed]);
  const correctIdx = 0;

  const play = async () => {
    if (result || locked || !recordings.allowed) return;
    if (await recordings.play(props.audioUrl)) setHeard(true);
  };

  const choose = (i) => {
    if (result || locked || picked != null || !heard || recordings.failed) return;
    setPicked(i);
    const ok = ordered[i].origIdx === correctIdx;
    sfx(ok ? 'good' : 'bad');
    finish(ok ? 1 : 0, 1);
  };

  if (!recordingUrl(props.audioUrl)) return <Empty type={type} text={tOr(t, 'lesson.audioPending', lang === 'ar' ? 'التسجيل غير متاح بعد.' : 'Recording is not available yet.')} />;
  if (!opts.length) return <Empty type={type} text={tOr(t, 'lesson.audioPending', lang === 'ar' ? 'هذا النشاط غير متاح بعد.' : 'This activity is not available yet.')} />;

  const cls = (i) => {
    if (result) {
      if (ordered[i].origIdx === correctIdx) return 'border-emerald-500 bg-emerald-50 ring-4 ring-emerald-200';
      if (picked === i) return 'border-rose-500 bg-rose-50 ring-4 ring-rose-200';
      return 'opacity-40 border-line';
    }
    return picked === i ? 'border-sky-500 bg-sky-50 ring-4 ring-sky-200' : 'border-line bg-surface hover:border-line';
  };

  return (
    <GameShell type={type} title={props.prompt || 'Listen and choose'} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}>
      <div className="mb-5 flex justify-center">
        <button type="button" onClick={play} disabled={locked || !!result || playing || !recordings.allowed}
          className={`gb-tile flex h-24 w-24 items-center justify-center rounded-full text-white outline-none transition ${theme.band} ${playing ? 'gb-pulse' : ''} disabled:opacity-40`}
          aria-label={t('lesson.playAudio')}>
          <svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor" aria-hidden="true">
            {playing
              ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
              : <path d="M8 5v14l11-7z" />}
          </svg>
        </button>
      </div>
      <p role="status" className="mb-4 text-center text-sm text-slate">{recordings.failed
        ? tOr(t, 'lesson.optionAudioFailed', lang === 'ar' ? 'تعذّر تشغيل التسجيل.' : uiText("Recording could not play."))
        : playing ? tOr(t, 'auto.playing', lang === 'ar' ? 'جارٍ التشغيل…' : uiText("Playing…"))
        : tOr(t, 'lesson.tapToHear', lang === 'ar' ? 'اضغط للاستماع' : uiText("Tap to hear"))}</p>
      <ul className="space-y-2">
        {ordered.map((o, i) => (
          <li key={i}>
            <button type="button" disabled={locked || !!result || !heard || recordings.failed} onClick={() => choose(i)}
              className={`w-full rounded-xl border-2 px-4 py-3 text-left text-base font-medium outline-none transition ${cls(i)} focus-visible:ring-4 ${theme.ring}`}
              dir="auto">
              {o.text}
            </button>
          </li>
        ))}
      </ul>
    </GameShell>
  );
}, 'ListenChooseBlock');
