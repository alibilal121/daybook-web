// arcadeGames.jsx — speed quiz with streak bonuses, balloon pop.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import {
  GameShell, Empty, Tile, PrimaryBtn, Stat, Heart,
  makeGame, useResult, useTimers, sfx, shuffle, PALETTE, themeOf,
  arr, nonEmpty, int, clamp, norm,
} from './gameKit';

/* ───────────── Speed Quiz ───────────── */
export const SpeedQuizBlock = makeGame(function SpeedQuiz({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.speedQuiz'; const theme = themeOf(type);
  const [started, setStarted] = useState(false);
  const questions = arr(props.questions).filter(q => q && nonEmpty(q.q) && arr(q.options).length >= 2);
  const secs = clamp(int(props.seconds, 12), 3, 120);
  const maxLives = clamp(int(props.lives, 3), 1, 9);
  const [qi, setQi] = useState(0);
  const [lives, setLives] = useState(maxLives);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState(null);
  const [time, setTime] = useState(secs);
  const [reveal, setReveal] = useState(false);
  const timers = useTimers();
  const { result, finish } = useResult(onAnswer);
  const cur = questions[qi];
  const orderedOptions = useMemo(() => cur
    ? shuffle(arr(cur.options).map((t, i) => ({ text: t, origIdx: i })), seed + qi * 7919)
    : [], [cur, seed, qi]);

  // countdown timer
  useEffect(() => {
    if (!started || !cur || picked != null || result || locked) return undefined;
    if (time <= 0) {
      // timeout
      setPicked(-1); setStreak(0); setLives(l => Math.max(0, l - 1)); sfx('bad');
      timers.set(() => advance(correctCount, Math.max(0, lives - 1)), 900);
      return undefined;
    }
    const id = setTimeout(() => setTime(t => t - 1), 1000);
    return () => clearTimeout(id);
  }, [started, time, cur, picked, result, locked]);

  if (questions.length < 1) return <Empty type={type} text="Add at least one question." />;
  if (!started) return <GameShell type={type} title={props.title}><PrimaryBtn theme={theme} onClick={() => setStarted(true)}>{t('lesson.startActivity')}</PrimaryBtn></GameShell>;

  const advance = (nextCorrect = correctCount, nextLives = lives) => {
    setPicked(null);
    setTime(secs);
    if (nextLives <= 0) { finish(nextCorrect, questions.length); return; }
    if (qi + 1 >= questions.length) { finish(nextCorrect, questions.length); return; }
    setQi(qi + 1);
  };

  const choose = (i) => {
    if (picked != null || result || locked) return;
    setPicked(i);
    const ok = orderedOptions[i].origIdx === 0;
    if (ok) {
      const bonus = Math.max(1, Math.round((time / secs) * 10)) + streak;
      setCorrectCount(n => n + 1); setScore(s => s + bonus); setStreak(st => st + 1); sfx('good');
    } else {
      setStreak(0); setLives(l => Math.max(0, l - 1)); sfx('bad');
    }
    timers.set(() => advance(correctCount + (ok ? 1 : 0), ok ? lives : Math.max(0, lives - 1)), 900);
  };

  const timePct = (time / secs) * 100;
  const timerColor = time > secs * 0.5 ? 'bg-emerald-500' : time > secs * 0.2 ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<>
        <Stat label="Q">{qi + 1}/{questions.length}</Stat>
        <Stat label={t('game.score')}>★ {score}</Stat>
        <span className="flex items-center gap-0.5">
          {Array.from({ length: maxLives }, (_, i) => <Heart key={i} on={i < lives} />)}
        </span>
      </>}>
      {/* timer bar */}
      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
        <div className={`h-full ${timerColor} transition-[width] duration-1000 ease-linear`} style={{ width: `${timePct}%` }} />
      </div>
      <p className="mb-5 text-center text-xl font-bold tabular-nums" dir="auto">{cur.q}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {orderedOptions.map((o, i) => {
          const correct = o.origIdx === 0;
          const cls = picked == null
            ? 'border-zinc-200 bg-white hover:border-zinc-300'
            : correct ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
              : picked === i ? 'border-rose-500 bg-rose-50 text-rose-900'
                : 'opacity-40 border-zinc-200';
          return (
            <button key={i} type="button" disabled={locked || !!result || picked != null} onClick={() => choose(i)}
              className={`gb-tile rounded-xl border-2 px-4 py-3 text-base font-semibold outline-none transition ${cls} focus-visible:ring-4 ${theme.ring}`}
              dir="auto">
              {o.text}
            </button>
          );
        })}
      </div>
      {streak >= 2 && <p className="mt-4 text-center text-sm font-bold text-amber-600">🔥 {streak} in a row!</p>}
    </GameShell>
  );
}, 'SpeedQuizBlock');

/* ───────────── Balloon Pop ───────────── */
export const BalloonPopBlock = makeGame(function BalloonPop({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.balloonPop'; const theme = themeOf(type);
  const [started, setStarted] = useState(false);
  const correct = arr(props.correct).filter(nonEmpty);
  const wrong = arr(props.wrong).filter(nonEmpty);
  const gameSecs = clamp(int(props.seconds, 30), 10, 180);
  const [popped, setPopped] = useState(new Set());
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [time, setTime] = useState(gameSecs);
  const [bubbles, setBubbles] = useState([]);
  const [reveal, setReveal] = useState(false);
  const nextIdRef = useRef(0);
  const timers = useTimers();
  const { result, finish } = useResult(onAnswer);

  // spawn balloons
  useEffect(() => {
    if (!started || result || locked) return undefined;
    const id = setInterval(() => {
      setBubbles(prev => {
        const isCorrectNext = Math.random() < correct.length / Math.max(1, correct.length + wrong.length);
        const pool = isCorrectNext ? correct : wrong;
        if (!pool.length) return prev;
        const text = pool[Math.floor(Math.random() * pool.length)];
        const id = ++nextIdRef.current;
        const left = 5 + Math.random() * 85;
        const dur = 4 + Math.random() * 3;
        const size = 56 + Math.random() * 20;
        const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        return [...prev, { id, text, correct: isCorrectNext, left, dur, size, color }];
      });
    }, 650);
    return () => clearInterval(id);
  }, [started, result, locked]);

  // countdown
  useEffect(() => {
    if (!started || result || locked) return undefined;
    if (time <= 0) { finish(score, Math.max(1, correct.length + misses * 0.5)); return undefined; }
    const id = setTimeout(() => setTime(t => t - 1), 1000);
    return () => clearTimeout(id);
  }, [started, time, result, locked]);

  if (!correct.length || !wrong.length) return <Empty type={type} text="Add correct and wrong items." />;
  if (!started) return <GameShell type={type} title={props.title}><p dir="auto">{props.prompt}</p><PrimaryBtn theme={theme} onClick={() => setStarted(true)}>{t('lesson.startActivity')}</PrimaryBtn></GameShell>;

  const pop = (b) => {
    if (result || locked) return;
    if (b.correct) {
      sfx('pop'); if (!popped.has(b.text)) setScore(s => s + 1); setPopped(p => new Set(p).add(b.text));
    } else {
      sfx('bad'); setMisses(m => m + 1);
    }
    setBubbles(prev => prev.filter(x => x.id !== b.id));
  };

  const allPopped = correct.every(c => popped.has(c));

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<><Stat label={t('game.score')}>★ {score}/{correct.length}</Stat><Stat label={t('game.miss')}>✗ {misses}</Stat><Stat label={t('game.time')}>{time}s</Stat></>}>
      <p className="mb-3 text-center text-base font-bold text-zinc-700" dir="auto">{props.prompt}</p>
      <div className="relative h-[420px] overflow-hidden rounded-xl border-2 border-sky-200 bg-gradient-to-b from-sky-50 to-white">
        {bubbles.map(b => (
          <button key={b.id} type="button" onClick={() => pop(b)}
            className="gb-tile absolute grid place-items-center rounded-full text-white font-bold text-sm shadow-lg hover:scale-110 transition-transform"
            style={{
              left: `${b.left}%`, bottom: '-70px', width: b.size, height: b.size,
              background: `radial-gradient(circle at 35% 30%, ${b.color}dd, ${b.color})`,
              animation: `gb-rise ${b.dur}s linear forwards`,
            }}
            onAnimationEnd={() => setBubbles(prev => prev.filter(x => x.id !== b.id))}>
            {b.text}
          </button>
        ))}
      </div>
      {allPopped && !result && (
        <div className="mt-4 text-center">
          <PrimaryBtn theme={theme} onClick={() => finish(score, correct.length)}>{t('game.finish')}</PrimaryBtn>
        </div>
      )}
    </GameShell>
  );
}, 'BalloonPopBlock');
