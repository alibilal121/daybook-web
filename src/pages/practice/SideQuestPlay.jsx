import { EryduBadgeIcon } from '../../components/ui/EryduArt';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock, CheckCircle2, XCircle, Sparkles, Volume2, Trophy, Target, RotateCcw, ArrowLeft, ArrowRight, X,
} from 'lucide-react';
import api from '../../api/client';
import {usePracticeCourse} from '../../lib/usePracticeCourse';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useQuestText } from './questText';

// Types the quiz can render. Anything else (e.g. speaking, which has no options) is skipped.
const PLAYABLE = new Set(['multiple-choice', 'listening', 'true-false', 'word-order', 'match']);
const FEEDBACK_MS = 1100;

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const squash = (s) => String(s ?? '').replace(/\s+/g, '');

function normalise(ex) {
  const options = Array.isArray(ex.options) ? ex.options : [];
  if (!PLAYABLE.has(ex.type) || options.length === 0) return null;
  if (ex.type === 'match' && options.length < 4) return null;
  return { ...ex, options };
}

export default function SideQuestPlay() {
  const { questId } = useParams();
  const {courseId,courseLoading}=usePracticeCourse();
  const nav = useNavigate();
  const { q, isAr } = useQuestText();
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | empty | error | done
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState(null); // { ok, answer }
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const correct = useRef(0);
  const finished = useRef(false);
  const timeLeftRef = useRef(0);
  const advanceTimer = useRef(null);
  const audioRef = useRef(null);

  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const quest = session?.quest;
  const exercises = session?.exercises || [];
  const title = (isAr && quest?.title_ar) || quest?.title || q('sideQuests');

  useSetPageTitle({ title, backTo: '/practice/quests' });

  // Load / restart
  useEffect(() => {
    let live = true;
    finished.current = false;
    correct.current = 0;
    setIndex(0); setFeedback(null); setResult(null); setStatus('loading');
    setSession(null);
    if(courseLoading||!courseId){setStatus(courseLoading?'loading':'empty');return()=>{live=false;clearTimeout(advanceTimer.current);audioRef.current?.pause();};}
    api.post(`/side-quests/${questId}/start`, {}, {headers:{'x-learning-course':courseId}})
      .then((r) => {
        if (!live) return;
        const list = (r.data.exercises || []).map(normalise).filter(Boolean);
        if (!list.length) { setStatus('empty'); return; }
        const ms = (r.data.quest?.timeLimitSeconds || 90) * 1000;
        timeLeftRef.current = ms;
        setTimeLeft(ms);
        setSession({ quest: r.data.quest, exercises: list, courseId });
        setStatus('ready');
      })
      .catch((e) => { if (live) setStatus(e?.response?.status === 404 ? 'empty' : 'error'); });
    return () => { live = false; clearTimeout(advanceTimer.current); };
  }, [questId, attempt, courseId, courseLoading]);

  const finish = useCallback(async () => {
    if (finished.current || !session) return;
    finished.current = true;
    clearTimeout(advanceTimer.current);
    audioRef.current?.pause();
    const total = session.exercises.length;
    const base = { correct: correct.current, total, timedOut: timeLeftRef.current <= 0 };
    setStatus('done');
    setResult({ ...base, pending: true });
    try {
      const r = await api.post(`/side-quests/${questId}/submit`, {
        correctCount: correct.current,
        totalCount: total,
        timeLeftMs: timeLeftRef.current,
      }, {headers:{'x-learning-course':session.courseId}});
      setResult({ ...base, xpEarned: r.data?.xpEarned || 0 });
    } catch {
      setResult({ ...base, xpEarned: 0 });
    }
  }, [session, questId]);

  // Countdown
  useEffect(() => {
    if (status !== 'ready') return undefined;
    const id = setInterval(() => {
      timeLeftRef.current = Math.max(0, timeLeftRef.current - 200);
      setTimeLeft(timeLeftRef.current);
      if (timeLeftRef.current <= 0) { clearInterval(id); finish(); }
    }, 200);
    return () => clearInterval(id);
  }, [status, finish]);

  const answer = useCallback((ok, shown) => {
    if (feedback || finished.current) return;
    if (ok) correct.current += 1;
    setFeedback({ ok, answer: shown });
    advanceTimer.current = setTimeout(() => {
      setFeedback(null);
      setIndex((i) => {
        if (i < exercises.length - 1) return i + 1;
        finish();
        return i;
      });
    }, FEEDBACK_MS);
  }, [feedback, exercises.length, finish]);

  const skipFeedback = useCallback(() => {
    if (!feedback) return;
    clearTimeout(advanceTimer.current);
    setFeedback(null);
    if (index < exercises.length - 1) setIndex(index + 1); else finish();
  }, [feedback, index, exercises.length, finish]);

  const quit = () => {
    if (window.confirm(q('quitConfirm'))) nav('/practice/quests');
  };

  /* ───────── states ───────── */
  if (status === 'loading') {
    return (
      <Shell>
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="h-72 rounded-2xl bg-white border border-zinc-200 animate-pulse" />
          <div className="h-96 rounded-2xl bg-white border border-zinc-200 animate-pulse" />
        </div>
      </Shell>
    );
  }

  if (status === 'empty' || status === 'error') {
    return (
      <Shell>
        <div className="mx-auto max-w-lg rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
            <Target size={28} className="text-emerald-600" />
          </div>
          <div className="text-base font-bold text-zinc-900 mb-5">
            {status === 'empty' ? q('noExercises') : q('loadFailed')}
          </div>
          <div className="flex justify-center gap-3">
            {status === 'error' && (
              <button onClick={() => setAttempt((n) => n + 1)}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg border border-zinc-200 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">
                <RotateCcw size={15} /> {q('tryAgain')}
              </button>
            )}
            <button onClick={() => nav('/practice/quests')}
              className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
              {q('back')}
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  if (status === 'done' && result) {
    const perfect = result.correct === result.total;
    return (
      <Shell>
        <div className="mx-auto max-w-xl rounded-2xl bg-white border border-zinc-200 px-6 py-12 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600">
            {perfect ? <Trophy size={36} /> : <Target size={36} />}
          </div>
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
            {result.timedOut ? q('timeUp') : q('results')}
          </div>
          {perfect && <div className="text-lg font-bold text-emerald-700 mb-1">{q('perfect')}</div>}
          <div className="text-5xl font-bold text-zinc-900 tabular-nums" dir="ltr">
            {result.correct}<span className="text-zinc-400">/{result.total}</span>
          </div>
          <div className="text-sm text-zinc-500 mt-1 mb-5">{q('score')}</div>
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-emerald-700 font-bold mb-8 min-h-[40px]">
            <Sparkles size={16} />
            {result.pending ? '…' : <span dir="ltr">+{result.xpEarned || 0}</span>} {q('xpEarned')}
          </div>
          <div className="flex flex-col-reverse sm:flex-row gap-3 justify-center">
            <button onClick={() => nav('/practice/quests')}
              className="px-5 h-11 rounded-lg border border-zinc-200 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">
              {q('allQuestsBtn')}
            </button>
            <button onClick={() => setAttempt((n) => n + 1)}
              className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
              <RotateCcw size={15} /> {q('tryAgain')}
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  /* ───────── playing ───────── */
  const ex = exercises[index];
  const totalMs = (quest.timeLimitSeconds || 90) * 1000;
  const ratio = Math.max(0, Math.min(1, timeLeft / totalMs));
  const timeTone = ratio > 0.5 ? 'bg-emerald-500 text-emerald-700' : ratio > 0.2 ? 'bg-warning text-ink' : 'bg-red-500 text-red-700';
  const [barTone, textTone] = timeTone.split(' ');

  return (
    <Shell>
      <div className="grid gap-6 lg:grid-cols-[340px_1fr] items-start">
        {/* ── Side panel (top bar on mobile) ── */}
        <aside className="rounded-2xl bg-white border border-zinc-200 p-5 lg:sticky lg:top-0">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-2xl">
              <EryduBadgeIcon emoji={quest.icon || '🎯'} size={27} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-bold text-zinc-900">{title}</div>
              <div className="text-xs text-zinc-500 tabular-nums">
                {q('question')} {index + 1} {q('of')} {exercises.length}
              </div>
            </div>
            <button onClick={quit} aria-label={q('quit')} title={q('quit')}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700">
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 flex gap-1.5" role="progressbar" aria-valuemin={0} aria-valuemax={exercises.length} aria-valuenow={index + 1}>
            {exercises.map((_, i) => (
              <div key={i} className={`h-1.5 flex-1 rounded-full ${i < index ? 'bg-emerald-500' : i === index ? 'bg-warning' : 'bg-zinc-200'}`} />
            ))}
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 mb-1.5">
              <span>{q('timeLeft')}</span>
              <span className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${textTone}`} dir="ltr">
                <Clock size={14} /> {Math.ceil(timeLeft / 1000)}{q('seconds')}
              </span>
            </div>
            <div className="h-2 rounded-full bg-zinc-200 overflow-hidden" dir="ltr">
              <div className={`h-full ${barTone} transition-[width] duration-200 ease-linear`} style={{ width: `${ratio * 100}%` }} />
            </div>
          </div>

          <p className="hidden lg:block mt-5 text-[11px] text-zinc-400">{q('keyHint')}</p>
        </aside>

        {/* ── Question card ── */}
        <section className="rounded-2xl bg-white border border-zinc-200 p-5 sm:p-8 min-h-[24rem]">
          <Exercise
            key={`${attempt}-${index}`}
            ex={ex}
            q={q}
            isAr={isAr}
            feedback={feedback}
            onAnswer={answer}
            audioRef={audioRef}
          />

          {feedback && (
            <div role="status" className={`mt-6 flex items-center justify-between gap-3 rounded-xl px-4 py-3 ${feedback.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
              <div className="flex min-w-0 items-center gap-2 text-sm font-bold">
                {feedback.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                <span>{feedback.ok ? q('correct') : q('wrong')}</span>
                {!feedback.ok && (
                  <span className="truncate font-medium opacity-90" dir="auto">
                    · {q('answerWas')}: {feedback.answer}
                  </span>
                )}
              </div>
              <button onClick={skipFeedback} className="shrink-0 rounded-lg bg-white/70 px-3 h-8 text-xs font-bold hover:bg-white">
                {q('next')}
              </button>
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="h-full overflow-y-auto bg-zinc-50">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1200px] mx-auto">{children}</div>
    </div>
  );
}

/* ───────────── exercise renderers ───────────── */

function Exercise({ ex, q, isAr, feedback, onAnswer, audioRef }) {
  const locked = !!feedback;
  const stem = (
    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 mb-5" dir="auto">
      {ex.question}
    </h2>
  );
  const image = ex.imageUrl && (
    <img src={ex.imageUrl} alt="" className="mb-5 h-44 w-44 rounded-xl object-cover" />
  );

  if (ex.type === 'word-order') {
    return <>{stem}{image}<WordOrder ex={ex} q={q} locked={locked} onAnswer={onAnswer} /></>;
  }
  if (ex.type === 'match') {
    return <>{stem}{image}<Match ex={ex} q={q} locked={locked} onAnswer={onAnswer} /></>;
  }
  return (
    <>
      {stem}
      {image}
      {ex.type === 'listening' && ex.audioUrl && <AudioButton url={ex.audioUrl} label={q('listen')} audioRef={audioRef} autoPlay />}
      <Choices ex={ex} q={q} isAr={isAr} feedback={feedback} onAnswer={onAnswer} />
    </>
  );
}

function AudioButton({ url, label, audioRef, autoPlay }) {
  const play = useCallback(() => {
    try {
      audioRef.current?.pause();
      const a = new Audio(url);
      audioRef.current = a;
      a.play().catch(() => {});
    } catch { /* ignore */ }
  }, [url, audioRef]);
  useEffect(() => { if (autoPlay) play(); }, [autoPlay, play]);
  return (
    <button onClick={play} aria-label={label}
      className="mb-5 inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 h-11 text-sm font-bold text-emerald-700 hover:bg-emerald-100">
      <Volume2 size={18} /> {label}
    </button>
  );
}

function Choices({ ex, q, feedback, onAnswer }) {
  const isTF = ex.type === 'true-false';
  const options = useMemo(() => ex.options, [ex]);
  const label = (opt) => {
    if (!isTF) return opt;
    return String(opt).toLowerCase() === 'true' ? q('trueLabel') : q('falseLabel');
  };
  const pick = useCallback((opt) => {
    if (feedback) return;
    const ok = String(opt).toLowerCase() === String(ex.correctAnswer).toLowerCase();
    onAnswer(ok, label(ex.correctAnswer));
    setSel(opt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feedback, ex, onAnswer]);
  const [sel, setSel] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (feedback) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) pick(options[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options, pick, feedback]);

  return (
    <div className={`grid gap-3 ${isTF ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
      {options.map((opt, i) => {
        const isCorrect = String(opt).toLowerCase() === String(ex.correctAnswer).toLowerCase();
        let tone = 'border-zinc-200 hover:border-emerald-400 hover:bg-emerald-50/40';
        if (feedback && isCorrect) tone = 'border-emerald-500 bg-emerald-50';
        else if (feedback && sel === opt) tone = 'border-red-500 bg-red-50';
        else if (feedback) tone = 'border-zinc-200 opacity-60';
        return (
          <button key={`${opt}-${i}`} onClick={() => pick(opt)} disabled={!!feedback}
            className={`flex min-h-[64px] items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start transition ${tone}`}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-xs font-bold text-zinc-500" dir="ltr">
              {i + 1}
            </span>
            <span className="flex-1 text-[17px] font-bold text-zinc-900" dir="auto">{label(opt)}</span>
            {feedback && isCorrect && <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />}
            {feedback && sel === opt && !isCorrect && <XCircle size={20} className="shrink-0 text-red-600" />}
          </button>
        );
      })}
    </div>
  );
}

function WordOrder({ ex, q, locked, onAnswer }) {
  const tiles = useMemo(() => shuffle(ex.options.map((w, i) => ({ id: i, w }))), [ex]);
  const [chosen, setChosen] = useState([]);
  const used = new Set(chosen.map((c) => c.id));
  const full = chosen.length === tiles.length;

  const check = () => {
    const built = chosen.map((c) => c.w).join('');
    onAnswer(squash(built) === squash(ex.correctAnswer), ex.correctAnswer);
  };

  return (
    <div>
      <p className="mb-3 text-sm text-zinc-500">{q('tapWords')}</p>
      <div className="mb-4 flex min-h-[72px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-zinc-200 p-3">
        {chosen.map((c, i) => (
          <button key={c.id} disabled={locked}
            onClick={() => setChosen(chosen.filter((_, k) => k !== i))}
            className="rounded-xl border-2 border-emerald-400 bg-emerald-50 px-4 py-2 text-lg font-bold text-zinc-900" dir="auto">
            {c.w}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {tiles.map((t) => (
          <button key={t.id} disabled={locked || used.has(t.id)}
            onClick={() => setChosen([...chosen, t])}
            className={`rounded-xl border-2 px-4 py-2 text-lg font-bold text-zinc-900 transition ${used.has(t.id) ? 'border-zinc-100 bg-zinc-100 text-transparent' : 'border-zinc-200 hover:border-emerald-400'}`} dir="auto">
            {t.w}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={() => setChosen([])} disabled={locked || !chosen.length}
          className="px-4 h-11 rounded-lg border border-zinc-200 text-sm font-semibold text-zinc-800 disabled:opacity-40">
          {q('reset')}
        </button>
        <button onClick={check} disabled={locked || !full}
          className="px-6 h-11 rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">
          {q('check')}
        </button>
      </div>
    </div>
  );
}

function Match({ ex, q, locked, onAnswer }) {
  const pairs = useMemo(() => {
    const out = [];
    for (let i = 0; i + 1 < ex.options.length; i += 2) out.push({ id: i / 2, a: ex.options[i], b: ex.options[i + 1] });
    return out;
  }, [ex]);
  const right = useMemo(() => shuffle(pairs), [pairs]);
  const [left, setLeft] = useState(null);
  const [done, setDone] = useState([]);
  const [wrong, setWrong] = useState(null);
  const mistakes = useRef(0);

  const pickRight = (p) => {
    if (locked || left === null || done.includes(p.id)) return;
    if (p.id === left) {
      const next = [...done, p.id];
      setDone(next); setLeft(null);
      if (next.length === pairs.length) onAnswer(mistakes.current === 0, '');
    } else {
      mistakes.current += 1;
      setWrong(p.id);
      setTimeout(() => setWrong(null), 500);
    }
  };

  return (
    <div>
      <p className="mb-3 text-sm text-zinc-500">{q('matchHint')}</p>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <div className="grid gap-3">
          {pairs.map((p) => (
            <button key={p.id} disabled={locked || done.includes(p.id)} onClick={() => setLeft(p.id)}
              className={`min-h-[56px] rounded-2xl border-2 px-4 py-2 text-start text-[17px] font-bold text-zinc-900 transition ${done.includes(p.id) ? 'border-emerald-500 bg-emerald-50 opacity-70' : left === p.id ? 'border-warning/40 bg-warning/10' : 'border-zinc-200 hover:border-emerald-400'}`} dir="auto">
              {p.a}
            </button>
          ))}
        </div>
        <div className="grid gap-3">
          {right.map((p) => (
            <button key={p.id} disabled={locked || done.includes(p.id)} onClick={() => pickRight(p)}
              className={`min-h-[56px] rounded-2xl border-2 px-4 py-2 text-start text-[17px] font-bold text-zinc-900 transition ${done.includes(p.id) ? 'border-emerald-500 bg-emerald-50 opacity-70' : wrong === p.id ? 'border-red-500 bg-red-50' : 'border-zinc-200 hover:border-emerald-400'}`} dir="auto">
              {p.b}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
