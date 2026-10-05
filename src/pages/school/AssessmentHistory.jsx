import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';

export default function AssessmentHistory() {
  const { t } = useLocale();
  const { locale } = useLocale();
  const nav = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    schoolApi.myAssessmentHistory(20)
      .then(setRows)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-10 text-center text-slate">{uiText("Loading…")}</div>;
  const rtl = locale === 'ar' || locale === 'ku';

  return (
    <div className="max-w-3xl mx-auto p-8" dir={rtl ? 'rtl' : 'ltr'}>
      <Link to="/school" className="text-sm text-emerald-700 hover:underline mb-4 inline-block">{uiText("← Back to school")}</Link>
      <h1 className="text-3xl font-extrabold mb-2">{uiText("📊 Exam history")}</h1>
      <p className="text-slate mb-8">{uiText("Past mock exams you've taken.")}</p>

      {rows.length === 0 ? (
        <div className="p-8 rounded-2xl border-2 border-dashed border-line text-center">
          <div className="text-5xl mb-3">📝</div>
          <div className="font-bold text-ink">{t('school.noExamsTaken')}</div>
          <Link to="/school/mock-exams" className="inline-block mt-4 px-5 h-11 leading-[2.75rem] bg-emerald-600 text-white rounded-xl font-bold">{uiText("Take your first mock exam")}</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(r => {
            const pct = r.percent;
            const tone = pct >= 80 ? 'emerald' : pct >= 60 ? 'amber' : 'rose';
            return (
              <button
                key={r.attempt_id}
                onClick={() => nav(`/school/mock-exams/${r.assessment_id}/result`, {
                  state: { result: { score: r.score, max_score: r.max_score, percent: pct, report: {} }, attempt_id: r.attempt_id },
                })}
                className="w-full text-left bg-surface rounded-2xl border-2 border-line p-5 hover:border-emerald-400 transition flex items-center gap-4"
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center font-extrabold text-xl shrink-0 bg-${tone}-50 border-2 border-${tone}-200 text-${tone}-700`}>
                  {pct}%
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-ink truncate">{r.title || r.assessment_code}</div>
                  <div className="text-xs text-slate mt-1">{r.score} / {r.max_score}{uiText(" correct · ")}{r.kind}</div>
                  <div className="text-xs text-slate mt-0.5">{new Date(r.submitted_at).toLocaleString()}</div>
                </div>
                <div className="text-slate">→</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
