import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, XCircle, MinusCircle, Lightbulb, Target } from 'lucide-react';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useSchoolText } from './schoolText';
import WrittenExamResult from './WrittenExamResult';

const tone = (p) => (p >= 80 ? 'emerald' : p >= 60 ? 'amber' : 'rose');
const TONES = {
  emerald: { text: 'text-emerald-600', bar: 'bg-emerald-500', ring: '#10b981' },
  amber: { text: 'text-ink', bar: 'bg-warning', ring: '#f59e0b' },
  rose: { text: 'text-rose-600', bar: 'bg-rose-500', ring: '#f43f5e' },
};

export default function MockExamResult() {
  const { assessmentId } = useParams();
  const nav = useNavigate();
  const { state } = useLocation();
  const { locale } = useLocale();
  const { q } = useSchoolText();
  const [result, setResult] = useState(state?.result || null);
  const [loading, setLoading] = useState(!state?.result);
  const [filter, setFilter] = useState('all');

  useSetPageTitle({ title: q('examComplete'), backTo: '/school/mock-exams' });

  // Opened without router state (refresh / shared link): load the latest submitted attempt.
  useEffect(() => {
    if (state?.result) return undefined;
    let live = true;
    (async () => {
      try {
        const id = state?.attempt_id
          || (await schoolApi.myAssessmentHistory(50)).find(h => h.assessment_id === assessmentId)?.attempt_id;
        if (!id) return;
        const a = await schoolApi.getAttempt(id, locale);
        if (live && a?.submitted_at && a.report) {
          const max = Number(a.max_score) || 0;
          setResult({ attempt_id: id, score: Number(a.score), max_score: max, percent: max ? Math.round((Number(a.score) / max) * 100) : 0, report: a.report });
        }
      } catch (e) { console.error(e); }
      finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, [state, assessmentId, locale]);

  const skills = useMemo(() => Object.entries(result?.report?.skills || {})
    .map(([id, s]) => ({ id, title: s.title || id, correct: s.correct, total: s.total, percent: s.total ? Math.round((s.correct / s.total) * 100) : 0 }))
    .sort((a, b) => a.percent - b.percent), [result]);

  if (loading) return <Frame><p className="pt-24 text-center text-sm text-zinc-500">{q('loading')}</p></Frame>;

  if (!result) {
    return (
      <Frame>
        <div className="mx-auto mt-16 max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center">
          <p className="text-zinc-600">{q('noResult')}</p>
          <Link to="/school/mock-exams" className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('backToExams')}</Link>
        </div>
      </Frame>
    );
  }

  if (result.report?.written) return <WrittenExamResult result={result} onRefresh={async () => {
    try {
      const a = await schoolApi.getAttempt(result.attempt_id, locale);
      setResult({attempt_id:a.attempt_id,score:a.score,max_score:a.max_score,report:a.report});
    } catch (e) { console.error(e); }
  }} />;

  const pct = result.percent;
  const T = TONES[tone(pct)];
  const letter = pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F';
  const per = result.report?.per_item || [];
  const shown = per.map((p, i) => ({ ...p, n: i + 1 })).filter(p => filter === 'all' || (filter === 'wrong' ? !p.correct : p.correct));
  const weak = skills.filter(s => s.percent < 60);
  const C = 2 * Math.PI * 52;

  return (
    <Frame>
      <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-6 pb-24 sm:px-6 lg:grid-cols-[340px_1fr] lg:px-10">
        {/* Score */}
        <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-6 text-center lg:sticky lg:top-6">
          <div className="relative mx-auto h-40 w-40" dir="ltr">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#e4e4e7" strokeWidth="10" />
              <circle cx="60" cy="60" r="52" fill="none" stroke={T.ring} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-4xl font-bold tabular-nums ${T.text}`}>{pct}%</span>
              <span className="text-xs font-semibold text-zinc-500">{q('gradeLabel')} {letter}</span>
            </div>
          </div>
          <div className="mt-4 text-lg font-bold text-zinc-900" dir="ltr">{result.score} / {result.max_score}</div>
          <div className="text-sm text-zinc-500">{q('correctOf')}</div>

          {weak.length > 0 && (
            <div className="mt-5 rounded-xl bg-rose-50 p-3 text-start">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-700"><Target size={13} /> {q('weakest')}</div>
              <ul className="space-y-0.5 text-sm text-rose-900">{weak.map(s => <li key={s.id} dir="auto">• {s.title}</li>)}</ul>
            </div>
          )}

          <div className="mt-6 grid gap-2">
            <button onClick={() => nav(`/school/mock-exams/${assessmentId}/runner`)} className="h-11 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700">{q('retakeExam')}</button>
            <Link to="/school/mastery" className="flex h-11 items-center justify-center rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">{q('seeMastery')}</Link>
            <Link to="/school/mock-exams" className="flex h-11 items-center justify-center rounded-xl text-sm font-semibold text-zinc-600 hover:bg-zinc-50">{q('moreExams')}</Link>
          </div>
        </aside>

        <main className="space-y-6">
          {skills.length > 0 && (
            <section className="rounded-2xl border border-zinc-200 bg-white p-6">
              <h2 className="mb-4 text-xs font-bold uppercase tracking-wide text-zinc-500">{q('bySkill')}</h2>
              <div className="space-y-4">
                {skills.map(s => {
                  const t = TONES[tone(s.percent)];
                  return (
                    <div key={s.id}>
                      <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                        <span className="font-semibold text-zinc-900" dir="auto">{s.title}</span>
                        <span className={`font-bold tabular-nums ${t.text}`} dir="ltr">{s.correct}/{s.total} · {s.percent}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-zinc-100" dir="ltr"><div className={`h-full ${t.bar}`} style={{ width: `${s.percent}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-zinc-200 bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-zinc-500">{q('review')}</h2>
              <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 text-xs font-semibold">
                {[['all', 'all'], ['wrong', 'wrongOnly'], ['right', 'rightOnly']].map(([k, label]) => (
                  <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className={`rounded-md px-3 py-1.5 ${filter === k ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}>{q(label)}</button>
                ))}
              </div>
            </div>
            <ol className="space-y-3">
              {shown.map(p => <ReviewRow key={p.item_id} p={p} q={q} />)}
            </ol>
          </section>
        </main>
      </div>
    </Frame>
  );
}

function ReviewRow({ p, q }) {
  const Icon = !p.answered ? MinusCircle : p.correct ? CheckCircle2 : XCircle;
  const color = !p.answered ? 'text-zinc-400' : p.correct ? 'text-emerald-600' : 'text-rose-600';
  const hasOpts = Array.isArray(p.options) && Number.isInteger(p.correct_index);
  const mine = p.user_answer?.selected_index;
  return (
    <li className="rounded-xl border border-zinc-200 p-4">
      <div className="flex items-start gap-3">
        <Icon size={20} className={`mt-0.5 shrink-0 ${color}`} />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-zinc-400" dir="ltr">#{p.n}</div>
          {p.question && <div className="mt-0.5 font-semibold text-zinc-900" dir="auto">{p.question}</div>}
          {hasOpts && (
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex gap-2"><dt className="shrink-0 text-zinc-500">{q('yourAnswer')}:</dt>
                <dd className={`font-medium ${p.correct ? 'text-emerald-700' : 'text-rose-700'}`} dir="auto">{p.answered && p.options[mine] != null ? p.options[mine] : q('notAnswered')}</dd></div>
              {!p.correct && <div className="flex gap-2"><dt className="shrink-0 text-zinc-500">{q('correctAnswer')}:</dt>
                <dd className="font-medium text-emerald-700" dir="auto">{p.options[p.correct_index]}</dd></div>}
            </dl>
          )}
          {!hasOpts && !p.question && <div className="text-sm text-zinc-500" dir="ltr">{p.code}</div>}
          {p.explanation && (
            <p className="mt-2 flex gap-2 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700" dir="auto"><Lightbulb size={16} className="mt-0.5 shrink-0 text-warning" /> <span><b>{q('explanation')}:</b> {p.explanation}</span></p>
          )}
        </div>
      </div>
    </li>
  );
}

function Frame({ children }) {
  return <div className="h-full overflow-y-auto bg-zinc-50">{children}</div>;
}
