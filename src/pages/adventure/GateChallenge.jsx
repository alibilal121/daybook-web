import BookQuestionChallenge from '../../components/lesson-renderer/games/BookQuestionChallenge';
import {bookQuestionText} from '../../i18n/adventureBookQuestions';
import { uiText } from "../../lib/uiText.js";
// GateChallenge.jsx — one gate, two actions.
//
//   🎮  Play         — starts the arcade round for this gate
//   📖  Read Lesson  — opens the real school lesson for this lesson
//
// After a round:
//   won   → Continue (back to the map)
//   lost  → Try again · Read Lesson

import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { adventureApi } from '../../api/adventure';
import { useLocale } from '../../contexts/LocaleContext';
import AdventureShell, { useUI, Panel } from './AdventureShell.jsx';
import AnswerCatcher from '../../components/lesson-renderer/games/AnswerCatcher';
import SnakeKnowledge from '../../components/lesson-renderer/games/SnakeKnowledge';
import AnswerCannon from '../../components/lesson-renderer/games/AnswerCannon';
import { Audio } from './engine/index.js';

const GAME_MAP = {
  book_match: BookQuestionChallenge,
  book_math: BookQuestionChallenge,
  catcher: AnswerCatcher,
  snake: SnakeKnowledge,
  cannon: AnswerCannon,
};

const LESSON_WEIGHT = 0.6;
const ARCADE_WEIGHT = 0.4;

function arcadeAccuracy({ correctCount, total, correct }) {
  const c = Number(correctCount);
  const t = Number(total);
  if (Number.isFinite(c) && Number.isFinite(t) && t > 0) {
    return Math.min(1, Math.max(0, c / t));
  }
  return correct ? 1 : 0;
}

function blendScore(lessonScore, arcadeScore) {
  const a = Math.min(1, Math.max(0, Number(arcadeScore) || 0));
  if (!Number.isFinite(lessonScore) || lessonScore === null) return a;
  const l = Math.min(1, Math.max(0, lessonScore));
  return Math.round((l * LESSON_WEIGHT + a * ARCADE_WEIGHT) * 1000) / 1000;
}

const panelStyle = (UI) => ({
  background: 'rgba(255, 252, 244, 0.28)',
  backdropFilter: 'blur(24px) saturate(140%)',
  WebkitBackdropFilter: 'blur(24px) saturate(140%)',
  border: '1px solid rgba(255, 255, 255, 0.45)',
  borderRadius: 16,
  boxShadow: '0 24px 64px rgba(110,72,28,0.18), inset 0 1px 0 rgba(255,255,255,0.55)',
});

export default function GateChallenge() {
  const { lessonId } = useParams();
  const [searchParams] = useSearchParams();
  const returnBookId = searchParams.get('book');
  const rawLessonScore = searchParams.get('lessonScore');
  const lessonScore = rawLessonScore === null ? null : Number(rawLessonScore);
  const nav = useNavigate();
  const { lang, t } = useLocale();
  const UI = useUI();
  const isAr = lang === 'ar';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [payload, setPayload] = useState(null);
  const [phase, setPhase] = useState('intro');
  const [replayKey, setReplayKey] = useState(0);
  const [lastScore, setLastScore] = useState(0);
  const [riderCode, setRiderCode] = useState('boy');
  const [riderVariant, setRiderVariant] = useState('seeker');
  const [saveError, setSaveError] = useState(null);
  const [awarded, setAwarded] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const a = await adventureApi.getMyAvatar();
        if (a && a.base_code) setRiderCode(a.base_code);
      } catch {}
      try {
        const v = localStorage.getItem('adventure_rider');
        if (v) setRiderVariant(v);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPayload(null);
    setAwarded(null);
    setSaveError(null);
    setPhase('intro');
    adventureApi.getGate(lessonId, returnBookId)
      .then((p) => { if (!cancelled) setPayload(p); })
      .catch((e) => { if (!cancelled) setError(e.response?.data?.error || e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [lessonId, returnBookId]);

  const Game = payload ? GAME_MAP[payload.gameType] : null;

  const hasQuestions = !!payload && payload.available !== false && (
    payload.gameType === 'book_match' ? payload.bookPairs?.length > 0 : payload.gameType === 'book_math' ? payload.bookTasks?.length > 0 : payload.gameType === 'cannon' ? payload.questions?.length > 0 : payload.statements?.length > 0
  );

  const onAnswer = ({ correct, score, correctCount, total }) => {
    const arcade = arcadeAccuracy({ correctCount, total, correct });
    const finalScore = blendScore(lessonScore, arcade);
    setLastScore(finalScore);

    if (!correct) { setPhase('lost'); return; }

    setPhase('won');
    setSaveError(null);
    adventureApi.advance(lessonId, finalScore)
      .then(r => setAwarded(r?.gate || null))
      .catch(e => setSaveError(e?.response?.data?.error || e?.message || 'save failed'));
  };

  const start = () => { if (!hasQuestions) return; setPhase('playing'); setReplayKey((k) => k + 1); };
  const back = () => {
    const target = returnBookId || payload?.bookId;
    nav(target ? '/adventure?book=' + target : '/adventure');
  };
  const readLesson = () => {
    Audio.init();
    Audio.select();
    nav(`/school/lessons/${lessonId}?gate=1${returnBookId ? '&book=' + returnBookId : ''}`);
  };

  if (loading) {
    return (
      <AdventureShell>
        <Panel style={{
          background: 'rgba(255, 252, 244, 0.28)',
          backdropFilter: 'blur(24px) saturate(140%)',
          WebkitBackdropFilter: 'blur(24px) saturate(140%)',
          border: '1px solid rgba(255, 255, 255, 0.45)',
          borderRadius: 16,
          boxShadow: '0 24px 64px rgba(110,72,28,0.18)',
        }}><div style={{ textAlign: 'center', color: UI.textDim, padding: 40 }}>…</div></Panel>
      </AdventureShell>
    );
  }

  if (error || !payload) {
    return (
      <AdventureShell>
        <Panel>
          <div style={{ textAlign: 'center', padding: 30 }}>
            <div style={{ color: '#C4534A', marginBottom: 20 }}>
              {error || (isAr ? 'لم يتم العثور على البوابة' : uiText("Gate not found"))}
            </div>
            <button onClick={back} style={primaryBtn(UI)}>
              {isAr ? 'رجوع إلى الخريطة' : uiText("Back to map")}
            </button>
          </div>
        </Panel>
      </AdventureShell>
    );
  }

  return (
    <AdventureShell>
      <div style={{ maxWidth: 460, margin: '-60px auto 0' }}>

        {/* ── Intro ───────────────────────────────────────── */}
        {phase === 'intro' && (
          <Panel style={{
            padding: '44px 38px 38px',
            background: 'rgba(255, 252, 244, 0.28)',
            backdropFilter: 'blur(24px) saturate(140%)',
            WebkitBackdropFilter: 'blur(24px) saturate(140%)',
            border: '1px solid rgba(255, 255, 255, 0.45)',
            borderRadius: 16,
            boxShadow: '0 24px 64px rgba(110,72,28,0.18), inset 0 1px 0 rgba(255,255,255,0.55)',
          }}>
            <div style={{ textAlign: 'center' }}>

              {/* Lesson title — the star of the screen */}
              <div style={{
                fontFamily: UI.serif, fontSize: 30, fontWeight: 600,
                color: UI.gold, letterSpacing: 0.4, lineHeight: 1.3,
                marginBottom: 22,
              }}>
                {payload.title}
              </div>

              {/* Instruction */}
              <div style={{
                color: UI.text, opacity: 0.78, marginBottom: 34,
                lineHeight: 1.8, fontSize: 14,
                fontFamily: isAr ? UI.arabic : UI.sans,
                direction: isAr ? 'rtl' : 'ltr',
              }}>
                {!hasQuestions ? t('adventure.noPublishedQuestions') : payload.gameType.startsWith('book_') ? bookQuestionText(lang).intro : isAr
                  ? 'اجمع 4 إجابات صحيحة لاجتياز البوابة، أو اقرأ الدرس أولاً.'
                  : uiText("Collect 4 correct answers to pass the gate — or read the lesson first.")}
              </div>

              {/* Actions — stacked, full width */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'stretch' }}>
                <button disabled={!hasQuestions} onClick={start} style={{ ...primaryBtn(UI), opacity: hasQuestions ? 1 : 0.5, width: '100%', padding: '15px 22px', fontSize: 14.5 }}>
                  {isAr ? '🎮 ابدأ التحدي' : uiText("🎮 Play")}
                </button>
                <button onClick={readLesson} style={{ ...secondaryBtn(UI), width: '100%', padding: '15px 22px', fontSize: 14.5 }}>
                  {isAr ? '📖 اقرأ الدرس' : uiText("📖 Read Lesson")}
                </button>
              </div>
            </div>
          </Panel>
        )}

        {/* ── Playing ─────────────────────────────────────── */}
        {phase === 'playing' && Game && hasQuestions && (
          <div style={{ padding: '0 0 8px', marginTop: -30 }}>
            <Game
              key={replayKey}
              props={{
                mode: 'adventure',
                bookPairs: payload.bookPairs,
                bookTasks: payload.bookTasks,
                lessonId,
                selectedBook: returnBookId,
                correctToWin: payload.correctToWin,
                statements: payload.statements,
                questions: payload.questions,
                riderCode,
                riderVariant,
                avatar: {
                  code: riderCode,
                  variant: riderVariant,
                  skin: riderCode === 'girl' ? '#F4CBA4' : '#EFC098',
                },
              }}
              onAnswer={onAnswer}
            />
          </div>
        )}

        {/* ── Won ─────────────────────────────────────────── */}
        {phase === 'won' && (
          <Panel style={{
            padding: '44px 38px 38px',
            background: 'rgba(255, 252, 244, 0.28)',
            backdropFilter: 'blur(24px) saturate(140%)',
            WebkitBackdropFilter: 'blur(24px) saturate(140%)',
            border: '1px solid rgba(255, 255, 255, 0.45)',
            borderRadius: 16,
            boxShadow: '0 24px 64px rgba(110,72,28,0.18), inset 0 1px 0 rgba(255,255,255,0.55)',
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 60, marginBottom: 12 }}>🏆</div>

              <div style={{
                fontFamily: UI.serif, fontSize: 28, fontWeight: 600,
                color: '#4E9C89', marginBottom: 10,
              }}>
                {isAr ? 'أحسنت! فتحت البوابة' : uiText("Well done! Gate unlocked")}
              </div>

              <div style={{
                display: 'inline-block',
                padding: '6px 16px', marginBottom: 16,
                borderRadius: 999,
                background: 'rgba(78,156,137,0.12)',
                border: '1px solid rgba(78,156,137,0.35)',
                fontFamily: UI.sans, fontSize: 13, fontWeight: 700,
                color: '#4E9C89',
              }}>
                {Math.round(lastScore * 100)}%
              </div>

              {awarded && awarded.xp_awarded > 0 && (
                <div style={{
                  fontFamily: UI.sans, fontSize: 14, fontWeight: 700,
                  color: UI.gold, marginBottom: 20,
                }}>
                  +{awarded.xp_awarded}{uiText(" XP")}{awarded.replay ? (isAr ? ' (إعادة)' : uiText(" (replay)")) : ''}
                </div>
              )}

              {saveError && (
                <div style={{
                  color: '#C4534A', fontSize: 12.5, marginBottom: 16,
                  fontFamily: UI.sans,
                }}>
                  {isAr
                    ? 'تعذّر حفظ تقدمك — حاول مرة أخرى قبل المغادرة.'
                    : uiText("Your progress could not be saved — try again before leaving.")}
                </div>
              )}

              <div style={{ marginTop: 8 }}>
                <button onClick={back} style={primaryBtn(UI)}>
                  {isAr ? 'العودة إلى الخريطة' : uiText("Continue")}
                </button>
              </div>
            </div>
          </Panel>
        )}

        {/* ── Lost ────────────────────────────────────────── */}
        {phase === 'lost' && (
          <Panel style={{
            padding: '44px 38px 38px',
            background: 'rgba(255, 252, 244, 0.28)',
            backdropFilter: 'blur(24px) saturate(140%)',
            WebkitBackdropFilter: 'blur(24px) saturate(140%)',
            border: '1px solid rgba(255, 255, 255, 0.45)',
            borderRadius: 16,
            boxShadow: '0 24px 64px rgba(110,72,28,0.18), inset 0 1px 0 rgba(255,255,255,0.55)',
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 60, marginBottom: 12 }}>💔</div>

              <div style={{
                fontFamily: UI.serif, fontSize: 28, fontWeight: 600,
                color: '#C4534A', marginBottom: 10,
              }}>
                {isAr ? 'لم تكتمل البوابة' : uiText("Gate not completed")}
              </div>

              <div style={{
                display: 'inline-block',
                padding: '6px 16px', marginBottom: 26,
                borderRadius: 999,
                background: 'rgba(196,83,74,0.10)',
                border: '1px solid rgba(196,83,74,0.32)',
                fontFamily: UI.sans, fontSize: 13, fontWeight: 700,
                color: '#C4534A',
              }}>
                {Math.round(lastScore * 100)}%
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button onClick={start} style={primaryBtn(UI)}>
                  {isAr ? 'حاول مجددًا' : uiText("Try again")}
                </button>
                <button onClick={readLesson} style={secondaryBtn(UI)}>
                  {isAr ? '📖 اقرأ الدرس' : uiText("📖 Read Lesson")}
                </button>
              </div>
            </div>
          </Panel>
        )}

      </div>
    </AdventureShell>
  );
}

/* ── Buttons ─────────────────────────────────────────────── */
function primaryBtn(UI) {
  return {
    padding: '14px 36px', borderRadius: 999, border: 'none',
    background: `linear-gradient(135deg, ${UI.goldLit}, #C4765A)`,
    color: '#0A0818', fontWeight: 800, fontSize: 14.5,
    cursor: 'pointer', letterSpacing: 0.4,
    boxShadow: '0 10px 36px rgba(232,160,92,0.32)',
    fontFamily: UI.sans,
  };
}
function secondaryBtn(UI) {
  return {
    padding: '14px 36px', borderRadius: 999,
    border: `1.5px solid ${UI.gold}`, background: 'transparent',
    color: UI.gold, fontWeight: 800, fontSize: 14.5,
    cursor: 'pointer', letterSpacing: 0.4,
    fontFamily: UI.sans,
  };
}
