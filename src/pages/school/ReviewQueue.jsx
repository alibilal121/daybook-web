import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { getRenderer } from '../../components/school/renderers/registry';
import { useLocale } from '../../contexts/LocaleContext';

export default function ReviewQueue() {
  const { t } = useLocale();
  const { locale } = useLocale();
  const nav = useNavigate();
  const rtl = locale === 'ar' || locale === 'ku';

  const [due, setDue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);   // { skillId, items, index, feedback }
  const [startedAt, setStartedAt] = useState(Date.now());

  useEffect(() => {
    schoolApi.reviewDue(locale).then(setDue).catch(console.error).finally(() => setLoading(false));
  }, [locale]);

  const startSkill = async (skillId) => {
    const items = await schoolApi.nextItems(skillId, locale, 5);
    if (!items.length) {
      alert(uiText("No items available for this skill yet."));
      return;
    }
    setSession({ skillId, items, index: 0, feedback: null });
    setStartedAt(Date.now());
  };

  const handleAnswer = async (ans) => {
    const item = session.items[session.index];
    setSession({ ...session, feedback: ans });
    try {
      await schoolApi.logAttempt({
        item_id: item.id,
        template_code: item.template_code,
        is_correct: ans.is_correct,
        score: ans.score,
        answer_json: ans.answer_json,
        duration_ms: Date.now() - startedAt,
        difficulty_at_time: item.difficulty,
      });
    } catch (e) { console.error(e); }
  };

  const next = async () => {
    if (session.index + 1 >= session.items.length) {
      setSession(null);
      // Refresh due list
      const fresh = await schoolApi.reviewDue(locale);
      setDue(fresh);
      return;
    }
    setSession({ ...session, index: session.index + 1, feedback: null });
    setStartedAt(Date.now());
  };

  // ── Active session ──
  if (session) {
    const item = session.items[session.index];
    const Renderer = getRenderer(item.template_code);
    const isLast = session.index === session.items.length - 1;
    const pct = ((session.index + (session.feedback ? 1 : 0)) / session.items.length) * 100;

    return (
      <div className="max-w-2xl mx-auto p-6" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => setSession(null)} className="text-slate hover:text-slate-900 text-2xl">✕</button>
          <div className="flex-1 h-3 rounded-full bg-line overflow-hidden">
            <div className="h-full bg-violet-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="text-sm font-bold text-slate">{session.index + 1} / {session.items.length}</div>
        </div>

        <div className="mb-2 text-xs font-bold text-violet-500 uppercase tracking-wide">{uiText("📅 Review")}</div>

        <div className="bg-surface rounded-2xl border border-line p-6 mb-4">
          {Renderer ? (
            <Renderer
              key={item.id + session.index}
              payload={item.payload}
              lang={locale}
              onAnswer={handleAnswer}
              locked={session.feedback !== null}
            />
          ) : (
            <div className="text-center text-slate">{t('school.rendererMissing')}</div>
          )}
        </div>

        {session.feedback && (
          <div className={`p-4 rounded-2xl mb-4 ${session.feedback.is_correct ? 'bg-emerald-50 border-2 border-emerald-200' : 'bg-rose-50 border-2 border-rose-200'}`}>
            <div className="flex items-center justify-between">
              <div className={`font-extrabold ${session.feedback.is_correct ? 'text-emerald-700' : 'text-rose-700'}`}>
                {session.feedback.is_correct ? uiText("✅ Correct!") : uiText("❌ Not quite")}
              </div>
              <button
                onClick={next}
                className={`h-10 px-6 rounded-xl font-bold text-white ${session.feedback.is_correct ? 'bg-emerald-600' : 'bg-rose-600'}`}
              >
                {isLast ? uiText("Done") : uiText("Continue")}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Due list ──
  if (loading) return <div className="p-10 text-center text-slate">{uiText("Loading…")}</div>;

  return (
    <div className="max-w-2xl mx-auto p-8" dir={rtl ? 'rtl' : 'ltr'}>
      <Link to="/school" className="text-sm text-emerald-700 hover:underline mb-4 inline-block">{uiText("← Back to school")}</Link>

      <h1 className="text-3xl font-extrabold mb-2">{uiText("📅 Review queue")}</h1>
      <p className="text-slate mb-8">{uiText("Skills you mastered are resurfacing on a spaced-repetition schedule — review them to keep them solid.")}</p>

      {due.length === 0 ? (
        <div className="p-8 rounded-2xl border-2 border-dashed border-line text-center">
          <div className="text-5xl mb-3">🎉</div>
          <div className="font-bold text-ink">{t('school.nothingDue')}</div>
          <p className="text-sm text-slate mt-2">{uiText("Master more skills and they'll start appearing here for review.")}</p>
          <Link to="/school" className="inline-block mt-4 px-5 py-2 bg-emerald-600 text-white rounded-xl font-bold">{uiText("Browse subjects")}</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {due.map(r => (
            <button
              key={r.skill_id}
              onClick={() => startSkill(r.skill_id)}
              className="w-full text-left p-4 rounded-2xl border-2 border-line bg-surface hover:border-violet-400 transition flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-ink">{r.title}</div>
                <div className="text-xs text-slate mt-1">{uiText("Last reviewed ")}{r.interval_days}{uiText("d ago · ease ")}{Number(r.ease_factor).toFixed(2)} · {Math.round(Number(r.mastery_score) * 100)}{uiText("% mastery")}</div>
              </div>
              <div className="text-2xl text-violet-500">▶</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
