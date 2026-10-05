import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';

const STATE_COLORS = {
  unseen: 'bg-raised text-ink',
  learning: 'bg-amber-100 text-amber-800',
  practiced: 'bg-sky-100 text-sky-800',
  mastered: 'bg-emerald-100 text-emerald-800',
  needs_review: 'bg-rose-100 text-rose-800',
};

export default function MasteryDashboard() {
  const { t } = useLocale();
  const { locale } = useLocale();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    schoolApi.myMastery(locale).then(setRows).catch(console.error).finally(() => setLoading(false));
  }, [locale]);

  if (loading) return <div className="p-10 text-center text-slate">{uiText("Loading…")}</div>;

  const rtl = locale === 'ar' || locale === 'ku';

  const counts = rows.reduce((acc, r) => { acc[r.state] = (acc[r.state] || 0) + 1; return acc; }, {});

  return (
    <div className="max-w-3xl mx-auto p-8" dir={rtl ? 'rtl' : 'ltr'}>
      <Link to="/school" className="text-sm text-emerald-700 hover:underline mb-4 inline-block">{uiText("← Back")}</Link>
      <h1 className="text-3xl font-extrabold mb-6">{uiText("📊 My mastery")}</h1>

      <div className="grid grid-cols-3 gap-3 mb-8">
        {Object.entries(STATE_COLORS).map(([state, cls]) => (
          <div key={state} className={`rounded-2xl p-4 ${cls}`}>
            <div className="text-xs font-bold uppercase tracking-wide opacity-70">{state.replace('_', ' ')}</div>
            <div className="text-3xl font-extrabold mt-1">{counts[state] || 0}</div>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="p-8 rounded-2xl border-2 border-dashed border-line text-center text-slate">{uiText("Nothing yet. Complete a lesson to start tracking mastery.")}</div>
      ) : (
        <div className="bg-surface rounded-2xl border border-line overflow-hidden">
          <table className="w-full">
            <thead className="bg-paper text-xs uppercase text-slate">
              <tr>
                <th className="text-left px-4 py-3 font-bold">{t('common.skill')}</th>
                <th className="text-left px-4 py-3 font-bold">{t('common.state')}</th>
                <th className="text-right px-4 py-3 font-bold">{t('common.score')}</th>
                <th className="text-right px-4 py-3 font-bold">{t('school.attempts')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(m => (
                <tr key={m.skill_id} className="border-t border-line">
                  <td className="px-4 py-3 text-sm font-medium text-ink">{m.title}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${STATE_COLORS[m.state]}`}>
                      {m.state.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-sm">{Math.round((m.mastery_score || 0) * 100)}%</td>
                  <td className="px-4 py-3 text-right font-mono text-sm text-slate">{m.evidence_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
