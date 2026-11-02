import { EryduArt } from '../../components/ui/EryduArt';
import { uiText } from "../../lib/uiText.js";
import { CourseVoicePicker } from '../../components/lesson/CourseVoicePicker';
import { useOptionAudio } from '../../components/lesson/useOptionAudio';
import { FeedbackSticker } from '../../components/lesson/FeedbackSticker';
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ShareResultButton from '../../components/chat/ShareResultButton';
import { toast } from 'react-toastify';
import api from '../../api/client';
import {localizeMatchSupport, isUnavailableListening} from '../../api/exerciseSupport';
import { LessonHeader } from '../../components/lesson/LessonHeader';
import { LessonFooter } from '../../components/lesson/LessonFooter';
import { QuestionBubble } from '../../components/lesson/QuestionBubble';
import { useLocale } from '../../contexts/LocaleContext';
import { Challenge } from '../../components/lesson/Challenge';
import { SlowAudioButton } from '../../components/lesson/SlowAudioButton';
import { tOr } from '../../lib/tOr';
import DailyLimit from '../../components/pro/DailyLimit';
import LessonFeedbackUnlock from '../../components/pro/LessonFeedbackUnlock';
import { sounds } from '../../lib/sounds';
import { WordBank } from '../../components/lesson/WordBank';
import { MatchingExercise } from '../../components/lesson/MatchingExercise';
import { SpeakExercise } from '../../components/lesson/SpeakExercise';
import { ClipExercise } from '../../components/lesson/ClipExercise';
import HearItButton from '../../components/clips/HearItButton';
import {
  UnscrambleGame, SentenceBuilderGame, WordGuessGame,
  WordSearchGame, CrosswordGame, SpinWheelGame,
} from '../../components/lesson-renderer/languageGames';

// Placeholder shown for the instant before /settings/game resolves.
const DEFAULT_MAX_HEARTS = 5;

// Exercise types that grade themselves and report through handleGameAnswer
// instead of the footer's Check button.
const SELF_GRADED = [
  'unscramble', 'sentence-builder', 'word-guess', 'word-search', 'crossword', 'spin-wheel',
  'matching', 'speak',
];

// The admin Lesson Studio saves some types under older names; render them
// with the same components ('match' = 'matching', 'speaking' = 'speak').
const TYPE_ALIASES = { match: 'matching', speaking: 'speak' };
const typeOf = (ex) => TYPE_ALIASES[ex?.type] || ex?.type;

function parseMeta(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try { return JSON.parse(raw) || {}; } catch { return {}; }
}

function toEmbedUrl(url) {
  if (!url) return '';
  if (url.includes('/embed/')) return url;
  const short = url.match(/youtu\.be\/([A-Za-z0-9_-]+)/);
  if (short) return `https://www.youtube.com/embed/${short[1]}`;
  const long = url.match(/[?&]v=([A-Za-z0-9_-]+)/);
  if (long) return `https://www.youtube.com/embed/${long[1]}`;
  return url;
}

// Hearts are owned by the server (GET/POST /learning/progress/hearts*).
// They used to live in localStorage with a hardcoded cap of 5, which is why
// the admin's Game settings (max / refill interval / refill amount /
// instant-refill cost) had no effect on the learner app.

function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${sec}s`;
}

// A key on the lesson id gives every lesson a fresh player. Without it, moving from one lesson
// straight to the next would reuse the finished lesson's state (completed screen, question number).
export default function Lesson() {
  const { lessonId } = useParams();
  return <LessonPlayer key={lessonId} />;
}

const byOrder = (a, b) => (Number(a?.order_number) || 0) - (Number(b?.order_number) || 0);

/** The lesson after `lesson`: the next one in its unit, else the first lesson of the next unit. */
async function findNextLesson(lesson) {
  if (!lesson || !lesson.unit_id) return null;
  const inUnit = [...((await api.get(`/learning/units/${lesson.unit_id}/lessons`)).data || [])].sort(byOrder);
  const i = inUnit.findIndex((l) => l.id === lesson.id);
  if (i >= 0 && inUnit[i + 1]) return inUnit[i + 1];
  const unit = (await api.get(`/learning/units/${lesson.unit_id}`)).data;
  if (!unit || !unit.course_id) return null;
  const units = [...((await api.get(`/learning/courses/${unit.course_id}/units`)).data || [])].sort(byOrder);
  const u = units.findIndex((x) => x.id === unit.id);
  const nextUnit = u >= 0 ? units[u + 1] : null;
  if (!nextUnit) return null;
  const first = [...((await api.get(`/learning/units/${nextUnit.id}/lessons`)).data || [])].sort(byOrder)[0];
  return first || null;
}

function LessonPlayer() {
  const { lessonId } = useParams();
  const nav = useNavigate();
  const { t, learningLang, lang } = useLocale();
  const label = (key, fallback, vars) => tOr(t, key, fallback, vars);

  const [lesson, setLesson] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [dailyLimit, setDailyLimit] = useState(null); // set when the free daily lesson is used up
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [wordBankAnswer, setWordBankAnswer] = useState([]);
  const [status, setStatus] = useState('none');
  const [hearts, setHearts] = useState(DEFAULT_MAX_HEARTS);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [watchingVideo, setWatchingVideo] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [nextLesson, setNextLesson] = useState(null); // { id, title } once found
  const [progressSaved, setProgressSaved] = useState(false);
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [refilling, setRefilling] = useState(false);
  const [unavailableAudioIds, setUnavailableAudioIds] = useState(() => new Set());

  // Global game settings (hearts economy). Defaults mirror the API fallbacks.
  const [game, setGame] = useState({
    hearts_max: DEFAULT_MAX_HEARTS,
    hearts_refill_minutes: 30,
    hearts_refill_amount: 1,
    hearts_refill_cost_xp: 0,
  });

  // Server-computed instant at which the next heart lands (ms epoch, or
  // null when hearts are full / regeneration is switched off).
  const [nextRefillAt, setNextRefillAt] = useState(null);

  // Ticks once a second so the regen countdown re-renders live.
  const [nowTs, setNowTs] = useState(() => Date.now());

  // Latest counters, so a save fired from a handler never reads stale state.
  const statsRef = useRef({ correctCount: 0, xpEarned: 0 });

  // ── Load lesson + exercises + saved attempt + hearts ──
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      api.get(`/learning/lessons/${lessonId}`).catch(() => ({ data: null })),
      api.get(`/learning/lessons/${lessonId}/exercises`).catch((e) => (
        e?.response?.status === 403 && e.response.data?.code === 'DAILY_LESSON_LIMIT'
          ? { data: [], limit: e.response.data }
          : { data: [] })),
      api
        .get(`/learning/progress/attempt/${lessonId}`)
        .catch(() => ({ data: { exists: false } })),
    ])
      .then(([lRes, eRes, aRes]) => {
        if (cancelled) return;

        if (eRes.limit) { setDailyLimit(eRes.limit); return; }
        const lessonData = lRes.data || null;
        const rawList = Array.isArray(eRes.data) ? eRes.data : eRes.data?.exercises || [];
        // Lesson Studio saves 'match' and 'speaking'; the renderers know them
        // as 'matching' and 'speak'.
        const exList = rawList.map(e => localizeMatchSupport(e, lang)).map((e) => (TYPE_ALIASES[e?.type] ? { ...e, type: TYPE_ALIASES[e.type] } : e));
        setLesson(lessonData);
        setExercises(exList);

        // ── Attempt: resume mid-lesson if there is an unfinished one ──
        const a = aRes.data || {};
        const savedIdx = Number(a.current_exercise) || 0;
        const attemptDone = a.completed === 1 || a.completed === true;
        const canResume =
          a.exists && !attemptDone && savedIdx > 0 && savedIdx < exList.length;

        if (canResume) {
          setIdx(savedIdx);
          setCorrectCount(Number(a.correct_count) || 0);
          setXpEarned(Number(a.xp_earned) || 0);
          statsRef.current = {
            correctCount: Number(a.correct_count) || 0,
            xpEarned: Number(a.xp_earned) || 0,
          };
          setResumed(true);
          setWatchingVideo(false);
          toast.info(`${t('lesson.resuming')} ${savedIdx + 1}`);
        } else if (lessonData?.video_url) {
          setWatchingVideo(true);
        }
      })
      .catch(() => {
        if (!cancelled) toast.error(t('lesson.failedLoad'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  // ── Hearts + game settings ───────────────
  // One call: the server applies any regeneration owed since the last
  // visit and returns the live count alongside the admin's settings.
  const applyHeartState = (d) => {
    if (!d) return;
    setGame({
      hearts_max: Number(d.hearts_max) || DEFAULT_MAX_HEARTS,
      hearts_refill_minutes: Number(d.hearts_refill_minutes) || 0,
      hearts_refill_amount: Number(d.hearts_refill_amount) || 1,
      hearts_refill_cost_xp: Number(d.hearts_refill_cost_xp) || 0,
    });
    const h = Number(d.hearts);
    if (Number.isFinite(h)) {
      setHearts(h);
      setOutOfHearts(h <= 0);
    }
    setNextRefillAt(d.nextRefillAt ?? null);
  };

  const syncHearts = async () => {
    try {
      const r = await api.get('/learning/progress/hearts');
      applyHeartState(r?.data);
      return r?.data ?? null;
    } catch {
      // Never lock a learner out because the hearts call failed — fall back
      // to the public settings endpoint and leave their hearts untouched.
      try {
        const r = await api.get('/settings/game');
        if (r?.data) {
          setGame((g) => ({
            hearts_max: Number(r.data.hearts_max) || g.hearts_max,
            hearts_refill_minutes: Number(r.data.hearts_refill_minutes) || 0,
            hearts_refill_amount: Number(r.data.hearts_refill_amount) || 1,
            hearts_refill_cost_xp: Number(r.data.hearts_refill_cost_xp) || 0,
          }));
        }
      } catch {
        /* keep defaults */
      }
      return null;
    }
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/learning/progress/hearts')
      .then((r) => {
        if (cancelled) return;
        applyHeartState(r?.data);
      })
      .catch(() => {
        if (!cancelled) syncHearts();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Countdown ticker: only while the out-of-hearts screen is up ──
  useEffect(() => {
    if (!outOfHearts) return undefined;
    setNowTs(Date.now());
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [outOfHearts]);

  // ── Collect the regenerated heart when its timer runs out ──
  // Without this the countdown hit 00:00 and simply sat there: the admin's
  // refill interval/amount were displayed but never actually granted.
  useEffect(() => {
    if (!outOfHearts || !nextRefillAt) return undefined;
    const due = nextRefillAt - Date.now();
    if (due <= 0) {
      syncHearts();
      return undefined;
    }
    const id = setTimeout(() => {
      syncHearts();
    }, due + 500);
    return () => clearTimeout(id);
  }, [outOfHearts, nextRefillAt]);

  // Keep the resume notice visible until dismissed, so restarting is always available.
  const restartFromBeginning = async () => {
    if (!window.confirm(lang === 'ar'
      ? 'هل تريد بدء هذا الدرس من البداية؟ سيتم مسح المحاولة المحفوظة لهذا الدرس فقط.'
      : 'Restart this lesson from the beginning? This replaces the saved attempt for this lesson only.')) return;
    try {
      await api.post(`/learning/progress/attempt/${lessonId}`, {
        current_exercise: 0, correct_count: 0, xp_earned: 0, completed: false,
      });
      statsRef.current = { correctCount: 0, xpEarned: 0 };
      setIdx(0);
      setCorrectCount(0);
      setXpEarned(0);
      setStatus('none');
      setResumed(false);
      toast.success(lang === 'ar' ? 'بدأ الدرس من البداية' : 'Lesson restarted');
    } catch {
      toast.error(lang === 'ar' ? 'تعذر إعادة بدء الدرس' : 'Could not restart this lesson');
    }
  };

  const ex = exercises[idx];
  const exType = typeOf(ex);
  const exMeta = parseMeta(ex?.metadata);
  const optionAudio = useOptionAudio(ex, exMeta, status !== 'none' || submitting || outOfHearts || completed);
  const audioUnavailable = isUnavailableListening(ex) || (exType === 'listening' && unavailableAudioIds.has(ex?.id));
  const totalEx = exercises.length;
  const embedUrl = lesson?.video_url ? toEmbedUrl(lesson.video_url) : '';

  const options = (ex?.options || []).map((opt, i) =>
    typeof opt === 'string' ? { id: i, text: opt } : opt
  );

  const saveAttempt = async (nextIdx, extra = {}) => {
    try {
      await api.post(`/learning/progress/attempt/${lessonId}`, {
        current_exercise: nextIdx,
        correct_count: statsRef.current.correctCount,
        xp_earned: statsRef.current.xpEarned,
        ...extra,
      });
    } catch (e) {
      console.warn('attempt save failed:', e);
    }
  };

  // Feeds the Mistakes list and pulls the exercise's words forward in the
  // spaced-repetition review queue. Fire-and-forget.
  const recordMistake = (userAnswer) => {
    if (!ex) return;
    api.post('/practice/mistakes', {
      exerciseId: ex.id,
      lessonId,
      userAnswer: userAnswer ?? '',
      correctAnswer: ex.correct_answer ?? '',
    }).catch(() => {});
  };

  const loseHeart = async () => {
    // Optimistic, then reconciled with the server's authoritative count.
    let optimistic = hearts;
    setHearts((h) => {
      optimistic = Math.max(0, h - 1);
      return optimistic;
    });

    let settled = optimistic;
    try {
      const r = await api.post('/learning/progress/hearts/lose');
      if (r?.data) {
        const h = Number(r.data.hearts);
        if (Number.isFinite(h)) settled = h;
        setGame((g) => ({
          hearts_max: Number(r.data.hearts_max) || g.hearts_max,
          hearts_refill_minutes: Number(r.data.hearts_refill_minutes) || 0,
          hearts_refill_amount: Number(r.data.hearts_refill_amount) || 1,
          hearts_refill_cost_xp: Number(r.data.hearts_refill_cost_xp) || 0,
        }));
        setNextRefillAt(r.data.nextRefillAt ?? null);
        setHearts(settled);
      }
    } catch {
      /* offline — keep the optimistic value for this session */
    }

    if (settled <= 0) {
      // give them a beat to see the wrong feedback, then lock
      setTimeout(() => setOutOfHearts(true), 800);
    }
  };

  const refillHearts = async () => {
    if (refilling) return;
    setRefilling(true);
    try {
      const r = await api.post('/learning/progress/hearts/refill');
      const data = r?.data || {};

      // Instant refill is disabled — hearts regen on a timer.
      if (data.disabled) {
        setNextRefillAt(data.nextRefillAt ?? null);
        toast.info(data.message || label('lesson.heartsRefillAuto', 'Hearts refill automatically over time.'));
        return;
      }

      // Not enough XP for a paid refill.
      if (data.insufficientXp) {
        toast.info(data.message || label('lesson.notEnoughXp', 'Not enough XP to refill.'));
        return;
      }

      const h = Number(data.hearts);
      setHearts(Number.isFinite(h) ? h : game.hearts_max);
      setNextRefillAt(data.nextRefillAt ?? null);
      setOutOfHearts(false);
      setSelected(null);
      setStatus('none');
      if (game.hearts_refill_cost_xp > 0 && data.xpSpent) {
        toast.success(label('lesson.heartsRefilled', 'Hearts refilled — {xp} XP spent', { xp: data.xpSpent }));
      }
    } catch (e) {
      const msg =
        e?.response?.data?.error ||
        e?.response?.data?.message ||
        e?.message ||
        label('lesson.refillFailed', 'Could not refill hearts');
      toast.error(msg);
    } finally {
      setRefilling(false);
    }
  };

  const handleSelect = (id) => {
    if (status !== 'none' || outOfHearts) return;
    setSelected(id);
    optionAudio.pronounce(options.findIndex((option) => option.id === id));
  };

  // When the lesson is finished, look up what comes next so the learner can go straight on.
  useEffect(() => {
    if (!completed || !lesson) return undefined;
    let cancelled = false;
    findNextLesson(lesson)
      .then((next) => { if (!cancelled) setNextLesson(next ? { id: next.id, title: next.title } : null); })
      .catch(() => { if (!cancelled) setNextLesson(null); });
    return () => { cancelled = true; };
  }, [completed, lesson]);

  const finishLesson = async () => {
    sounds.lessonComplete();
    setCompleted(true);
    await saveAttempt(totalEx, { completed: true });
    try {
      await api.post(`/learning/progress/lesson/${lessonId}`, {});
    } catch (e) {
      console.warn('progress save failed:', e);
    } finally {
      setProgressSaved(true);
    }
  };

  const handleCheck = async () => {
    if (outOfHearts || audioUnavailable) return;

    if (status === 'correct') {
      if (idx < totalEx - 1) {
        setIdx(idx + 1);
        setSelected(null);
        setWordBankAnswer([]);
        setStatus('none');
      } else {
        await finishLesson();
      }
      return;
    }

    if (status === 'wrong') {
      // If we just hit zero hearts, don't let them retry
      if (hearts <= 0) {
        setOutOfHearts(true);
        return;
      }
      setSelected(null);
      setWordBankAnswer([]);
      setStatus('none');
      return;
    }

    // Word-bank: validate via joined answer
    const isWordOrder = exType === 'word-order';
    if (!isWordOrder && selected === null) return;
    if (isWordOrder && wordBankAnswer.length === 0) return;

    let chosenText;
    if (exType === 'word-order') {
      // Languages that separate words with spaces (English, Spanish...) store the answer with spaces;
      // Chinese does not. The server ignores spacing for word order, this keeps the offline fallback right.
      const spaced = String(ex.correct_answer ?? '').includes(' ');
      chosenText = wordBankAnswer.map((i) => options[i]?.text ?? options[i]).join(spaced ? ' ' : '');
    } else {
      const chosen = options.find((o) => o.id === selected) ?? options[selected];
      chosenText = chosen?.text ?? chosen;
    }
    const correctText = ex.correct_answer;

    setSubmitting(true);
    try {
      const r = await api
        .post(`/learning/exercises/${ex.id}/submit`, { answer: chosenText })
        .catch(() => null);

      const isCorrect = r?.data?.correct ?? (chosenText === correctText);

      if (isCorrect) {
        sounds.correct();
        const gain = r?.data?.xpReward || ex.xp_reward || 5;
        const nextCount = statsRef.current.correctCount + 1;
        const nextXp = statsRef.current.xpEarned + gain;
        statsRef.current = { correctCount: nextCount, xpEarned: nextXp };

        setStatus('correct');
        setCorrectCount(nextCount);
        setXpEarned(nextXp);

        // Persist progress so a refresh lands on the next question.
        await saveAttempt(Math.min(idx + 1, totalEx));
      } else {
        sounds.wrong();
        setStatus('wrong');
        recordMistake(chosenText);
        loseHeart();
      }
    } catch {
      toast.error(t('lesson.failedSubmit'));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Bridge for the self-graded games (unscramble, sentence-builder, etc.) ──
  const handleGameAnswer = async (correct) => {
    if (!ex || submitting) return;
    setSubmitting(true);
    try {
      // Submit to backend for progress tracking (answer text is opaque here)
      await api.post(`/learning/exercises/${ex.id}/submit`, { answer: correct ? 'GAME_OK' : 'GAME_FAIL' }).catch(() => null);
      if (correct) {
        sounds.correct();
        const gain = ex.xp_reward || 5;
        const nextCount = statsRef.current.correctCount + 1;
        const nextXp = statsRef.current.xpEarned + gain;
        statsRef.current = { correctCount: nextCount, xpEarned: nextXp };
        setStatus('correct');
        setCorrectCount(nextCount);
        setXpEarned(nextXp);
        await saveAttempt(Math.min(idx + 1, totalEx));
      } else {
        sounds.wrong();
        setStatus('wrong');
        recordMistake('');
        loseHeart();
      }
    } finally {
      setSubmitting(false);
    }
  };

  // "Can't speak now": move on with no XP and no heart lost.
  const skipExercise = async () => {
    if (!ex || submitting) return;
    setSelected(null);
    setWordBankAnswer([]);
    setStatus('none');
    if (idx < totalEx - 1) {
      setIdx(idx + 1);
      await saveAttempt(idx + 1);
    } else {
      await finishLesson();
    }
  };

  // ── Loading ──────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-line border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  // ── Out of hearts ────────────────────────
  if (outOfHearts) {
    // Instant refill is only available when the admin sets a cost > 0.
    // With cost = 0, hearts regenerate on a timer and we show a countdown.
    const paidRefill = game.hearts_refill_cost_xp > 0;
    const remaining = nextRefillAt ? nextRefillAt - nowTs : null;
    const waiting = remaining !== null && remaining > 0;
    const countdown = waiting ? formatCountdown(remaining) : null;

    return (
      <div className="min-h-screen bg-paper flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="mb-6 flex justify-center"><EryduArt name="heart_broken" size={140} alt="Out of hearts" /></div>

          <h1 className="text-3xl font-extrabold text-ink mb-2">
            {t('lesson.outOfHearts')}
          </h1>
          <p className="text-slate font-bold mb-8">{uiText("You made ")}{correctCount}{uiText(" correct answer")}{correctCount === 1 ? '' : uiText("s")}{uiText(" before running out.")}</p>

          {/* Hearts display (all empty) */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {Array.from({ length: game.hearts_max }).map((_, i) => (
              <div
                key={i}
                className="w-8 h-8 rounded-full bg-rose-100 border-2 border-rose-200
                           flex items-center justify-center text-rose-300"
              >
                <EryduArt name="heart_empty" size={28} alt="" />
              </div>
            ))}
          </div>

          {/* Timer card (always shown when hearts regen) */}
          {waiting && (
            <div className="mb-8 rounded-2xl border-2 border-line bg-surface px-5 py-4">
              <div className="text-xs font-extrabold uppercase tracking-widest text-slate">{uiText("Next heart in")}</div>
              <div className="mt-1 text-4xl font-extrabold tabular-nums text-emerald-600">
                {countdown}
              </div>
              {game.hearts_refill_minutes > 0 && (
                <div className="mt-2 text-xs font-bold text-slate">
                  +{game.hearts_refill_amount}{uiText(" heart")}{game.hearts_refill_amount === 1 ? '' : uiText("s")}{uiText(" every ")}{game.hearts_refill_minutes}{uiText(" min")}</div>
              )}
            </div>
          )}

          {/* Options */}
          <div className="space-y-3">
            {/* Paid instant refill — only when admin enabled it */}
            {paidRefill && (
              <button
                onClick={refillHearts}
                disabled={refilling}
                className="w-full h-14 rounded-2xl bg-emerald-600 text-white text-base font-extrabold
                           uppercase tracking-wide shadow-[0_4px_0_0_#047857]
                           hover:bg-emerald-700 active:translate-y-[4px] active:shadow-none transition
                           disabled:opacity-60 disabled:cursor-not-allowed
                           disabled:active:translate-y-0 disabled:active:shadow-[0_4px_0_0_#047857]"
              >
                {refilling ? label('lesson.refilling', 'Refilling…') : label('lesson.refillNow', '♥ Refill now — {xp} XP', { xp: game.hearts_refill_cost_xp })}
              </button>
            )}

            <button
              onClick={() => nav(-1)}
              className="w-full h-14 rounded-2xl bg-surface border-2 border-line text-slate
                         text-base font-extrabold uppercase tracking-wide
                         shadow-[0_4px_0_0_rgba(0,0,0,0.08)]
                         hover:bg-paper active:translate-y-[4px] active:shadow-none transition"
            >{t('auto.quit_lesson')}</button>
          </div>

          {!paidRefill && (
            <p className="text-xs text-slate font-bold mt-6">
              {label('lesson.heartsRefillFree', 'Hearts refill automatically over time — no XP needed.')}
            </p>
          )}
          {paidRefill && (
            <p className="text-xs text-slate font-bold mt-6">
              {label('lesson.waitForHeart', 'Or wait {time} for your next free heart.', { time: countdown || label('lesson.aBit', 'a bit') })}
            </p>
          )}
        </div>
      </div>
    );
  }

  // ── Video step ───────────────────────────
  if (watchingVideo && embedUrl) {
    return (
      <div className="min-h-screen bg-paper">
        <header className="mx-auto w-full max-w-[1140px] px-4 lg:px-8 pt-5 lg:pt-8 flex items-center justify-between">
          <button
            onClick={() => setWatchingVideo(false)}
            className="w-9 h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center
                       text-slate hover:bg-surface active:scale-95 transition text-xl font-bold"
            aria-label={t('lesson.closeVideo')}
          >
            ✕
          </button>
          <span className="text-xs lg:text-sm font-extrabold uppercase tracking-widest text-slate">{uiText("🎥 Watch first")}</span>
        </header>

        <main className="mx-auto w-full max-w-[900px] px-4 lg:px-8 py-6 lg:py-10">
          <div className="mb-6">
            <p className="text-xs font-extrabold uppercase tracking-widest text-slate mb-2">{t('auto.lesson_video')}</p>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-ink">
              {lesson?.title || label('lesson.untitled', 'Lesson')}
            </h1>
            <p className="text-slate font-bold mt-1">{t('auto.watch_the_video_then_practice')}</p>
          </div>

          <div className="rounded-2xl overflow-hidden border-2 border-line bg-black shadow-lg">
            <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
              <iframe
                src={embedUrl}
                title={lesson?.title || label('lesson.videoTitle', 'Lesson video')}
                className="absolute inset-0 w-full h-full"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setWatchingVideo(false)}
              className="h-14 rounded-2xl bg-emerald-600 text-white text-base font-extrabold
                         uppercase tracking-wide shadow-[0_4px_0_0_#047857]
                         hover:bg-emerald-700 active:translate-y-[4px] active:shadow-none transition"
            >{uiText("▶ Start exercises")}</button>
            <button
              onClick={() => setWatchingVideo(false)}
              className="h-14 rounded-2xl bg-surface border-2 border-line text-slate text-base font-extrabold
                         uppercase tracking-wide shadow-[0_4px_0_0_rgba(0,0,0,0.08)]
                         hover:bg-paper active:translate-y-[4px] active:shadow-none transition"
            >{t('auto.skip_video')}</button>
          </div>
        </main>
      </div>
    );
  }

  // ── Completion ───────────────────────────
  if (completed) {
    const accuracy = totalEx > 0 ? (correctCount / totalEx) * 100 : 0;
    const title = accuracy === 100 ? label('lesson.perfect', 'Perfect!') : accuracy >= 70 ? label('lesson.greatJob', 'Great job!') : label('lesson.niceWork', 'Nice work!');

    return (
      <div className="min-h-screen bg-paper">
        <main className="mx-auto w-full max-w-[600px] px-6 py-16 lg:py-24 text-center">
          <FeedbackSticker state="completed" className="w-40 h-40 mx-auto mb-6" />
          <h1 className="text-3xl lg:text-4xl font-extrabold text-ink mb-2">{title}</h1>
          <p className="text-slate font-bold mb-10">{t('lesson.finished')}</p>

          <div className="grid grid-cols-3 gap-3 mb-10">
            <StatCard label="XP" value={`+${xpEarned}`} color="amber" />
            <StatCard label={t('lesson.correctCount')} value={`${correctCount}/${totalEx}`} />
            <StatCard label={t('lesson.accuracy')} value={`${Math.round(accuracy)}%`} />
          </div>

          <div className="flex flex-col gap-3 mb-4">
            <ShareResultButton
              label={t('profile.shareResult')}
              payload={{
                kind: 'lesson',
                title: (typeof lesson !== 'undefined' && lesson?.title) || label('lesson.lessonResult', 'Lesson result'),
                score: correctCount,
                total: totalEx,
                lessonId,
                url: `/learn/lesson/${lessonId}`,
                message: label('lesson.shareMessage', 'I scored {correct}/{total} on this lesson!', { correct: correctCount, total: totalEx }),
              }}
            />
          </div>

          <LessonFeedbackUnlock lessonKind="language" lessonId={lessonId} onRetry={()=>nextLesson?nav('/lesson/'+nextLesson.id,{replace:true}):nav(-1)} overlay compact />
          {nextLesson && (
            <button
              onClick={() => nav(`/lesson/${nextLesson.id}`, { replace: true })}
              disabled={!progressSaved}
              className="w-full h-14 rounded-2xl bg-emerald-600 text-white text-base font-extrabold
                         uppercase tracking-wide shadow-[0_4px_0_0_#047857] mb-3
                         hover:bg-emerald-700 active:translate-y-[4px] active:shadow-none transition
                         disabled:opacity-60 disabled:cursor-wait"
            >{label('lesson.nextLesson', 'Next lesson')}</button>
          )}
          <button
            onClick={() => nav(-1)}
            className={nextLesson
              ? 'w-full h-12 rounded-2xl border-2 border-line bg-surface text-ink text-sm font-extrabold uppercase tracking-wide hover:bg-paper transition'
              : `w-full h-14 rounded-2xl bg-emerald-600 text-white text-base font-extrabold
                 uppercase tracking-wide shadow-[0_4px_0_0_#047857]
                 hover:bg-emerald-700 active:translate-y-[4px] active:shadow-none transition`}
          >{nextLesson ? label('lesson.backToUnit', 'Back') : label('lesson.btnContinue', 'Continue')}</button>
        </main>
      </div>
    );
  }

  if (dailyLimit) return <DailyLimit info={dailyLimit} />;

  // ── No exercises ─────────────────────────
  if (!ex) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-6">
        <div className="text-center">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-lg font-extrabold text-ink mb-6">{t('auto.no_exercises_in_this_lesson')}</p>
          <button
            onClick={() => nav(-1)}
            className="h-12 px-8 rounded-2xl bg-emerald-600 text-white font-extrabold
                       uppercase tracking-wide shadow-[0_4px_0_0_#047857]
                       hover:bg-emerald-700 active:translate-y-[4px] active:shadow-none transition"
          >{t('auto.go_back')}</button>
        </div>
      </div>
    );
  }

  // ── Exercise ─────────────────────────────
  const percentage = ((idx + (status === 'correct' ? 1 : 0)) / totalEx) * 100;

  return (
    <div className="min-h-screen bg-surface pb-[180px] sm:pb-[140px]">
      <LessonHeader
        hearts={hearts}
        percentage={percentage}
        hasActiveSubscription={false}
      />

      <main className="mx-auto w-full max-w-[1140px] px-4 lg:px-8 py-6 lg:py-10">
        {resumed && (
          <div className="mx-auto max-w-[520px] mb-6 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-4 py-3 text-center">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">
              {t('lesson.resumedBadge')} {idx + 1}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => setResumed(false)} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
                {lang === 'ar' ? 'متابعة الدرس' : 'Continue lesson'}
              </button>
              <button type="button" onClick={restartFromBeginning} className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800">
                {lang === 'ar' ? 'البدء من البداية' : 'Restart from beginning'}
              </button>
            </div>
          </div>
        )}

        <div className="text-center text-xs font-extrabold uppercase tracking-widest text-slate mb-6">
          {t('lesson.question')} {idx + 1} {t('lesson.of')} {totalEx}
        </div>

        {audioUnavailable ? (
          <section role="status" className="mx-auto max-w-[520px] rounded-2xl border-2 border-amber-200 bg-amber-50 p-6 text-center">
            <h2 className="font-bold text-amber-900">{label('lesson.audioPendingTitle', lang === 'ar' ? 'الصوت غير متاح بعد' : uiText("Audio is not available yet"))}</h2>
            <p className="mt-2 text-sm text-amber-900">{label('lesson.audioPendingBody', lang === 'ar' ? 'يمكنك تجاوز هذا السؤال ومتابعة التدريب. لن تخسر قلوبًا ولن تحصل على نقاط لهذا السؤال.' : uiText("Skip this question to continue practicing. You will not lose hearts or earn XP for this question."))}</p>
            <button type="button" onClick={skipExercise} disabled={submitting} className="mt-5 rounded-xl bg-amber-800 px-5 py-3 font-bold text-white disabled:opacity-50">{label('lesson.skipPendingAudio', lang === 'ar' ? 'تجاوز سؤال الصوت' : uiText("Skip audio question"))}</button>
          </section>
        ) : (<>
        <QuestionBubble question={ex.question} status={status} />

        {!ex.audio_url && (
          <div className="mb-6 flex justify-center"><CourseVoicePicker lessonId={ex.lesson_id} audioUrl={exMeta.option_audio?.[0]?.audio_url || ex.audio_url} locale={exMeta.lang} onChange={optionAudio.stop} /></div>
        )}

        {ex.audio_url && (
          <SlowAudioButton audioUrl={ex.audio_url} onUnavailable={() => {
            if (exType === 'listening') setUnavailableAudioIds((previous) => new Set(previous).add(ex.id));
          }} />
        )}

        {ex.image_url && (
          <div className="mb-6 rounded-2xl overflow-hidden border-2 border-line">
            <img
              src={ex.image_url}
              alt=""
              className="w-full h-48 object-cover"
              onError={(e) => {
                e.currentTarget.parentElement.style.display = 'none';
              }}
            />
          </div>
        )}

        {/* Language-learning games (self-graded) */}
        {exType === 'unscramble' && (
          <UnscrambleGame exercise={ex} onComplete={handleGameAnswer} />
        )}
        {exType === 'sentence-builder' && (
          <SentenceBuilderGame exercise={ex} onComplete={handleGameAnswer} />
        )}
        {exType === 'word-guess' && (
          <WordGuessGame exercise={ex} onComplete={handleGameAnswer} />
        )}
        {exType === 'word-search' && (
          <WordSearchGame exercise={ex} onComplete={handleGameAnswer} />
        )}
        {exType === 'crossword' && (
          <CrosswordGame exercise={ex} onComplete={handleGameAnswer} />
        )}
        {exType === 'spin-wheel' && (
          <SpinWheelGame exercise={ex} onComplete={handleGameAnswer} />
        )}
        {exType === 'matching' && (
          <MatchingExercise
            key={ex.id}
            options={ex.options || []}
            onComplete={handleGameAnswer}
            onPronounce={optionAudio.pronounce}
            disabled={status !== 'none' || submitting}
          />
        )}
        {exType === 'clip' && (
          <ClipExercise key={ex.id} clip={exMeta.clip} revealed={status !== 'none'} />
        )}
        {exType === 'speak' && (
          <SpeakExercise
            key={ex.id}
            target={ex.correct_answer}
            lang={exMeta.lang || 'zh-CN'}
            pinyin={exMeta.pinyin}
            onComplete={handleGameAnswer}
            onSkip={skipExercise}
            disabled={status !== 'none' || submitting}
            t={(k, f) => { const v = t(k); return v && v !== k ? v : f; }}
          />
        )}

        {optionAudio.failed && <p role="status" className="mb-4 text-sm text-slate">{label('lesson.optionAudioFailed', lang === 'ar' ? 'تعذّر تشغيل التسجيل. يمكنك متابعة التمرين.' : uiText("Recording could not play. You can continue the exercise."))}</p>}

        {/* Classic exercise formats */}
        {SELF_GRADED.includes(exType) ? null : exType === 'word-order' ? (
          <WordBank
            options={options.map((o) => (typeof o === 'string' ? o : o.text ?? ''))}
            answer={wordBankAnswer}
            onChange={setWordBankAnswer}
            onPronounce={optionAudio.pronounce}
            status={status}
            disabled={status !== 'none' || submitting}
          />
        ) : (
          <Challenge
            options={options}
            onSelect={handleSelect}
            status={status}
            selectedOption={selected}
            disabled={status !== 'none' || submitting}
            type="SELECT"
            illustrate={/^eng-a1-u\d{2}-l[1-8]$/.test(lessonId)}
          />
        )}

        {status !== 'none' && Array.isArray(exMeta.words) && exMeta.words.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {exMeta.words.slice(0, 4).map((w) => (
              <HearItButton key={w} word={w} lang={exMeta.clip?.lang || learningLang} />
            ))}
          </div>
        )}


        </>)}
      </main>

      {!audioUnavailable && <LessonFooter
        onCheck={handleCheck}
        status={status}
        correctAnswer={exType === 'matching' ? null : ex.correct_answer}
        disabled={
          outOfHearts ||
          submitting ||
          (status === 'none' && SELF_GRADED.includes(exType)) ||
          (status === 'none' && exType === 'word-order' && wordBankAnswer.length === 0) ||
          (status === 'none' && exType !== 'word-order' && selected === null) ||
          (status === 'wrong' && hearts <= 0)
        }
      />}
    </div>
  );
}

function StatCard({ label, value, color }) {
  const isAmber = color === 'amber';
  return (
    <div
      className={
        'rounded-2xl border-2 p-4 ' +
        (isAmber ? 'bg-amber-50 border-amber-200' : 'bg-surface border-line')
      }
    >
      <div className={'text-2xl font-extrabold ' + (isAmber ? 'text-amber-600' : 'text-ink')}>
        {value}
      </div>
      <div
        className={
          'text-[10px] font-extrabold uppercase tracking-widest mt-1 ' +
          (isAmber ? 'text-amber-600' : 'text-slate')
        }
      >
        {label}
      </div>
    </div>
  );
}
