import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';

export default function MockExamList() {
  const { t } = useLocale();
  const { locale } = useLocale();
  const nav = useNavigate();
  const [curriculum, setCurriculum] = useState(null);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const cur = await schoolApi.myCurriculum();
        setCurriculum(cur);
        if (cur?.grade_id) {
          setExams(await schoolApi.listAssessments(cur.grade_id, locale));
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [locale]);

  if (loading) return <div className="p-10 text-center text-slate">{uiText("Loading…")}</div>;

  if (!curriculum?.grade_id) {
    return (
      <div className="max-w-2xl mx-auto p-8 text-center">
        <div className="text-6xl mb-4">🎓</div>
        <h1 className="text-2xl font-extrabold mb-2">{t('school.enrollGradeFirst')}</h1>
        <p className="text-slate mb-6">{uiText("Pick your grade to see available mock exams.")}</p>
        <Link to="/school" className="inline-block px-6 h-12 leading-[3rem] bg-emerald-600 text-white rounded-xl font-bold">{uiText("Go to School")}</Link>
      </div>
    );
  }

  const rtl = locale === 'ar' || locale === 'ku';

  return (
    <div className="max-w-3xl mx-auto p-8" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="mb-4 flex items-center justify-between">
        <Link to="/school" className="text-sm text-emerald-700 hover:underline">{uiText("← Back to school")}</Link>
        <Link to="/school/exam-history" className="text-sm font-bold text-emerald-700 hover:underline">{uiText("Exam history →")}</Link>
      </div>

      <h1 className="text-3xl font-extrabold mb-2">{uiText("📝 Mock exams")}</h1>
      <p className="text-slate mb-8">{uiText("Timed exams that simulate the ministerial format. Your score report will show which skills need work.")}</p>

      {exams.length === 0 ? (
        <div className="p-8 rounded-2xl border-2 border-dashed border-line text-center">
          <div className="text-5xl mb-3">📭</div>
          <div className="font-bold text-ink">{t('school.noMockExams')}</div>
          <p className="text-sm text-slate mt-2">{uiText("Check back soon — your teachers are preparing them.")}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {exams.map(e => (
            <div key={e.id} className="bg-surface rounded-2xl border-2 border-line p-6 hover:border-emerald-400 transition">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="text-xs font-bold text-slate uppercase tracking-wide mb-1">
                    {e.kind === 'mock_exam' ? uiText("Mock exam") : e.kind === 'term_exam' ? uiText("Term exam") : e.kind}
                  </div>
                  <h3 className="text-xl font-extrabold text-ink">
                    {e.title || e.title_en || e.code}
                  </h3>
                  <div className="flex gap-4 mt-3 text-sm text-slate">
                    <span>⏱ {e.duration_minutes}{uiText(" min")}</span>
                    <span>📊 {e.blueprint_count}{uiText(" section")}{e.blueprint_count === 1 ? '' : uiText("s")}</span>
                    {e.attempt_count > 0 && (
                      <span className="text-emerald-700 font-bold">
                        ✓ {e.completed_count}{uiText(" attempt")}{e.completed_count === 1 ? '' : uiText("s")}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => nav(`/school/mock-exams/${e.id}/runner`)}
                  className="h-12 px-6 rounded-xl bg-emerald-600 text-white font-extrabold hover:bg-emerald-700 whitespace-nowrap"
                >
                  {e.attempt_count > 0 ? uiText("Retake") : uiText("Start exam")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
