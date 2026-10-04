import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';

export default function MockExamResult() {
  const { t } = useLocale();
  const { assessmentId } = useParams();
  const nav = useNavigate();
  const { state } = useLocation();
  const { locale } = useLocale();
  const rtl = locale === 'ar' || locale === 'ku';

  const result = state?.result;

  if (!result) {
    return (
      <div className="p-10 text-center">
        <p className="text-slate">{uiText("No result to show.")}</p>
        <Link to="/school/mock-exams" className="inline-block mt-6 px-6 h-12 leading-[3rem] bg-emerald-600 text-white rounded-xl font-bold">{uiText("Back to exams")}</Link>
      </div>
    );
  }

  const pct = result.percent;
  const color = pct >= 80 ? 'emerald' : pct >= 60 ? 'amber' : 'rose';
  const grade = pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F';

  // Sort skills by weakness (lowest % first)
  const skills = Object.entries(result.report?.skills || {})
    .map(([id, s]) => ({
      id,
      percent: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
      correct: s.correct,
      total: s.total,
    }))
    .sort((a, b) => a.percent - b.percent);

  return (
    <div className="max-w-2xl mx-auto p-8" dir={rtl ? 'rtl' : 'ltr'}>
      {/* Big score */}
      <div className="text-center mb-8">
        <div className="text-7xl mb-4">
          {pct >= 80 ? '🎉' : pct >= 60 ? '👍' : '💪'}
        </div>
        <h1 className="text-3xl font-extrabold text-ink mb-2">{t('school.examComplete')}</h1>
        <div className={`text-6xl font-extrabold text-${color}-600 tabular-nums my-4`}>
          {pct}%
        </div>
        <div className="text-xl font-bold text-slate">
          {result.score} / {result.max_score}{uiText(" correct · Grade ")}{grade}
        </div>
      </div>

      {/* Skill breakdown */}
      {skills.length > 0 && (
        <div className="bg-surface rounded-2xl border border-line p-6 mb-6">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-4">{uiText("By skill")}</h2>
          <div className="space-y-3">
            {skills.map(s => (
              <div key={s.id}>
                <div className="flex items-center justify-between mb-1 text-sm">
                  <span className="font-mono text-xs text-slate truncate">{s.id}</span>
                  <span className={`font-bold ${s.percent < 60 ? 'text-rose-600' : s.percent < 80 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {s.percent}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-raised overflow-hidden">
                  <div
                    className={`h-full ${
                      s.percent < 60 ? 'bg-rose-500' : s.percent < 80 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${s.percent}%` }}
                  />
                </div>
                <div className="text-xs text-slate mt-0.5">{s.correct} / {s.total}{uiText(" correct")}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Per-item list (compact) */}
      <details className="bg-surface rounded-2xl border border-line p-5 mb-6">
        <summary className="cursor-pointer font-bold text-sm text-slate-700">{uiText("Show all ")}{result.report?.per_item?.length || 0}{uiText(" questions")}</summary>
        <div className="mt-4 space-y-2">
          {(result.report?.per_item || []).map((p, i) => (
            <div key={p.item_id} className="flex items-center gap-3 p-2 rounded-lg border border-line text-xs">
              <span className="w-6 font-bold text-slate">{i + 1}</span>
              <span className={`w-6 text-center ${p.correct ? 'text-emerald-600' : 'text-rose-600'}`}>
                {p.correct ? '✅' : '❌'}
              </span>
              <span className="font-mono text-slate-600 flex-1 truncate">{p.code}</span>
              <span className="px-2 py-0.5 bg-raised rounded font-mono">{p.template_code}</span>
            </div>
          ))}
        </div>
      </details>

      <div className="flex gap-3">
        <button
          onClick={() => nav(`/school/mock-exams/${assessmentId}/runner`)}
          className="flex-1 h-12 rounded-2xl border-2 border-line font-bold text-ink hover:bg-paper"
        >{uiText("Retake exam")}</button>
        <Link
          to="/school/mock-exams"
          className="flex-1 h-12 rounded-2xl bg-emerald-600 text-white font-extrabold hover:bg-emerald-700 flex items-center justify-center"
        >{uiText("More exams")}</Link>
      </div>
    </div>
  );
}
