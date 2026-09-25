import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';

export default function SkillDetail() {
  const { t } = useLocale();
  const { skillId } = useParams();
  const { locale } = useLocale();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    schoolApi.skillDetail(skillId, locale)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [skillId, locale]);

  if (loading) return <div className="p-10 text-center text-slate">Loading…</div>;
  if (!data) return <div className="p-10 text-center text-slate">{t('school.skillNotFound')}</div>;

  const rtl = locale === 'ar' || locale === 'ku';
  const { skill, mastery, review, stats, lessons, items } = data;
  const score = mastery ? Math.round(Number(mastery.mastery_score) * 100) : 0;
  const state = mastery?.state || 'unseen';

  const stateColors = {
    unseen: 'bg-zinc-100 text-zinc-700',
    learning: 'bg-amber-100 text-amber-800',
    practiced: 'bg-sky-100 text-sky-800',
    mastered: 'bg-emerald-100 text-emerald-800',
    needs_review: 'bg-rose-100 text-rose-800',
  };

  return (
    <div className="max-w-3xl mx-auto p-8" dir={rtl ? 'rtl' : 'ltr'}>
      <Link to="/school/mastery" className="text-sm text-emerald-700 hover:underline mb-4 inline-block">← Back to mastery</Link>

      <div className="mb-6">
        <div className="text-xs font-mono text-slate mb-1">{skill.code}</div>
        <h1 className="text-3xl font-extrabold text-ink">{skill.title}</h1>
        <div className="flex gap-3 mt-3">
          <span className={`text-xs font-bold px-3 py-1 rounded-lg ${stateColors[state]}`}>
            {state.replace('_', ' ')}
          </span>
          <span className="text-xs text-slate">Difficulty {skill.difficulty}/5</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-line p-6 mb-6">
        <div className="text-xs font-bold text-slate uppercase tracking-wide mb-3">{t('school.mastery')}</div>
        <div className="flex items-end gap-4 mb-3">
          <div className="text-5xl font-extrabold text-ink tabular-nums">{score}%</div>
          <div className="text-sm text-slate pb-2">{stats.correct} / {stats.attempts} correct</div>
        </div>
        <div className="h-3 rounded-full bg-zinc-100 overflow-hidden">
          <div className={`h-full ${score >= 80 ? 'bg-emerald-500' : score >= 60 ? 'bg-sky-500' : 'bg-amber-500'}`} style={{ width: `${score}%` }} />
        </div>
        {stats.last_attempt && (
          <div className="text-xs text-slate mt-3">Last attempt: {new Date(stats.last_attempt).toLocaleDateString()}</div>
        )}
      </div>

      {review && (
        <div className="bg-white rounded-2xl border border-line p-6 mb-6">
          <div className="text-xs font-bold text-slate uppercase tracking-wide mb-3">{t('school.reviewSchedule')}</div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-ink">Next review: {new Date(review.due_at).toLocaleDateString()}</div>
              <div className="text-xs text-slate mt-1">Every {review.interval_days} day{review.interval_days === 1 ? '' : 's'} · ease {Number(review.ease_factor).toFixed(2)}</div>
            </div>
            <Link to="/school/review" className="h-10 px-5 rounded-xl bg-violet-600 text-white font-bold hover:bg-violet-700 flex items-center">{t('school.reviewNow')}</Link>
          </div>
        </div>
      )}

      {lessons.length > 0 && (
        <div className="bg-white rounded-2xl border border-line p-6 mb-6">
          <div className="text-xs font-bold text-slate uppercase tracking-wide mb-3">{t('school.lessonsTeachSkill')}</div>
          <div className="space-y-2">
            {lessons.map(l => (
              <Link key={l.id} to={`/school/lessons/${l.id}`} className="flex items-center gap-3 p-3 rounded-xl border border-line hover:border-emerald-400 transition">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">▶</div>
                <div className="flex-1"><div className="font-semibold text-ink text-sm">{l.title}</div></div>
                <div className="text-slate">→</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {items.length > 0 && (
        <details className="bg-white rounded-2xl border border-line p-5">
          <summary className="cursor-pointer font-bold text-sm text-slate-700">Practice items for this skill ({items.length})</summary>
          <div className="mt-4 space-y-2">
            {items.map(i => (
              <div key={i.id} className="flex items-center gap-3 p-2 rounded-lg border border-line text-xs">
                <span className="font-mono text-slate-600 flex-1 truncate">{i.code}</span>
                <span className="text-slate">diff {Number(i.difficulty).toFixed(1)}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
