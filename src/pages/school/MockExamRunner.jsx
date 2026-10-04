import { uiText } from "../../lib/uiText.js";
import { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { getRenderer } from '../../components/school/renderers/registry';
import { useLocale } from '../../contexts/LocaleContext';

export default function MockExamRunner() {
  const { t } = useLocale();
  const { assessmentId } = useParams();
  const { locale } = useLocale();
  const nav = useNavigate();
  const rtl = locale === 'ar' || locale === 'ku';

  const [attempt, setAttempt] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // itemId -> { answer_json, is_correct }
  const [durationSec, setDurationSec] = useState(3600);
  const [remaining, setRemaining] = useState(3600);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // ── Load attempt ──
  useEffect(() => {
    (async () => {
      try {
        const started = await schoolApi.startAssessment(assessmentId);
        const a = await schoolApi.getAttempt(started.attempt_id, locale);
        setAttempt(a);
        // Use assessment duration if available via the assessment list
        const exams = await schoolApi.listAssessments(null, locale).catch(() => []);
        const thisExam = exams.find(x => x.id === assessmentId);
        const secs = (thisExam?.duration_minutes || 60) * 60;
        setDurationSec(secs);
        setRemaining(secs);
        setStartedAt(started.started_at);
      } catch (e) {
        setError(e.response?.data?.error || e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [assessmentId, locale]);

  // ── Timer ──
  useEffect(() => {
    if (!startedAt || submitting || !attempt) return;
    const t = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) {
          clearInterval(t);
          handleSubmit(true); // auto-submit
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt, submitting, attempt]);

  const recordAnswer = (itemId, payload) => {
    setAnswers(prev => ({ ...prev, [itemId]: payload }));
  };

  const handleSubmit = async (auto = false) => {
    if (submitting) return;
    if (!auto) {
      const unanswered = (attempt.items || []).filter(it => !answers[it.id]).length;
      if (unanswered > 0 && !confirm(`You have ${unanswered} unanswered question(s). Submit anyway?`)) return;
    }
    setSubmitting(true);
    try {
      const payload = (attempt.items || []).map(it => ({
        item_id: it.id,
        answer_json: answers[it.id]?.answer_json || {},
      }));
      const result = await schoolApi.submitAttempt(attempt.attempt_id, payload);
      // Navigate to result with state
      nav(`/school/mock-exams/${assessmentId}/result`, {
        state: { result, attempt_id: attempt.attempt_id, assessment_id: assessmentId },
      });
    } catch (e) {
      alert(e.response?.data?.error || 'Submit failed');
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate">{uiText("Loading exam…")}</div>;
  if (error) return (
    <div className="p-10 text-center" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="text-6xl mb-4">⚠️</div>
      <div className="font-bold text-ink">{error}</div>
      <Link to="/school/mock-exams" className="inline-block mt-6 px-6 h-12 leading-[3rem] bg-emerald-600 text-white rounded-xl font-bold">{uiText("Back to exams")}</Link>
    </div>
  );
  if (!attempt || !attempt.items?.length) {
    return (
      <div className="p-10 text-center" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="text-6xl mb-4">📭</div>
        <div className="font-bold text-ink">{t('school.examNoItems')}</div>
        <Link to="/school/mock-exams" className="inline-block mt-6 px-6 h-12 leading-[3rem] bg-emerald-600 text-white rounded-xl font-bold">{uiText("Back")}</Link>
      </div>
    );
  }

  const item = attempt.items[index];
  const Renderer = getRenderer(item.template_code);
  const isLast = index === attempt.items.length - 1;
  const answeredCount = Object.keys(answers).length;
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const lowTime = remaining < 300;

  return (
    <div className="max-w-2xl mx-auto p-6 pb-32" dir={rtl ? 'rtl' : 'ltr'}>
      {/* Sticky header with timer */}
      <div className="sticky top-0 z-20 bg-surface rounded-2xl border-2 border-line p-4 mb-6 flex items-center gap-4">
        <button
          onClick={() => { if (confirm('Leave the exam? Progress is saved.')) nav('/school/mock-exams'); }}
          className="text-slate hover:text-slate-900 text-2xl"
        >✕</button>
        <div className="flex-1">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wide">{t('school.mockExam')}</div>
          <div className="text-sm font-bold text-ink">
            {answeredCount} / {attempt.items.length}{uiText(" answered")}</div>
        </div>
        <div className={`text-2xl font-extrabold tabular-nums ${lowTime ? 'text-rose-600 animate-pulse' : 'text-ink'}`}>
          ⏱ {mm}:{ss}
        </div>
      </div>

      {/* Question dots navigator */}
      <div className="flex flex-wrap gap-1 mb-6">
        {attempt.items.map((it, i) => {
          const ans = answers[it.id];
          return (
            <button
              key={it.id}
              onClick={() => setIndex(i)}
              className={`w-8 h-8 rounded-lg text-xs font-bold transition ${
                i === index
                  ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                  : ans
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-raised text-slate-600 hover:bg-line'
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      {/* Question */}
      <div className="bg-surface rounded-2xl border border-line p-6 mb-4">
        <div className="mb-4 text-xs font-bold text-slate-400 uppercase tracking-wide">{uiText("Question ")}{index + 1}{uiText(" of ")}{attempt.items.length}
        </div>
        {Renderer ? (
          <Renderer
            key={item.id}
            payload={item.payload}
            lang={locale}
            onAnswer={(a) => recordAnswer(item.id, a)}
            locked={false}
            examMode
          />
        ) : (
          <div className="p-6 text-center text-slate">{uiText("Template ")}{item.template_code}{uiText(" not supported")}</div>
        )}
      </div>

      {/* Prev / Next / Submit */}
      <div className="fixed bottom-0 left-0 right-0 bg-surface border-t-2 border-line p-4 z-10">
        <div className="max-w-2xl mx-auto flex gap-3">
          <button
            onClick={() => setIndex(i => Math.max(0, i - 1))}
            disabled={index === 0}
            className="h-12 px-6 rounded-xl border-2 border-line font-bold text-ink disabled:opacity-30 hover:bg-paper"
          >{uiText("← Prev")}</button>
          {isLast ? (
            <button
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="flex-1 h-12 rounded-xl bg-emerald-600 text-white font-extrabold hover:bg-emerald-700 disabled:opacity-40"
            >
              {submitting ? uiText("Submitting…") : uiText("Submit exam")}
            </button>
          ) : (
            <button
              onClick={() => setIndex(i => i + 1)}
              className="flex-1 h-12 rounded-xl bg-emerald-600 text-white font-extrabold hover:bg-emerald-700"
            >{uiText("Next →")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
