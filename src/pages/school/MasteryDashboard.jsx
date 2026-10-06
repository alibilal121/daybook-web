import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Target, RotateCcw, ChevronRight, ChevronLeft } from 'lucide-react';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useSchoolText } from './schoolText';

const STATES = ['mastered', 'practiced', 'learning', 'needs_review', 'unseen'];
const CHIP = {
  unseen: 'bg-zinc-100 text-zinc-700',
  learning: 'bg-orange-100 text-orange-800',
  practiced: 'bg-blue-100 text-blue-800',
  mastered: 'bg-emerald-100 text-emerald-800',
  needs_review: 'bg-rose-100 text-rose-800',
};
const BAR = { unseen: 'bg-zinc-300', learning: 'bg-orange-500', practiced: 'bg-blue-500', mastered: 'bg-emerald-500', needs_review: 'bg-rose-500' };

export default function MasteryDashboard() {
  const { locale } = useLocale();
  const { q, isAr } = useSchoolText();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const [filter, setFilter] = useState('all');
  const Chevron = isAr ? ChevronLeft : ChevronRight;

  useSetPageTitle({ title: q('mastery'), backTo: '/school' });

  const load = useCallback(() => {
    setStatus('loading');
    schoolApi.myMastery(locale, true)
      .then(r => { setRows(Array.isArray(r) ? r : []); setStatus('ready'); })
      .catch(e => { console.error(e); setStatus('error'); });
  }, [locale]);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => rows.reduce((a, r) => { a[r.state] = (a[r.state] || 0) + 1; return a; }, {}), [rows]);
  const overall = rows.length ? Math.round((rows.reduce((s, r) => s + Number(r.mastery_score || 0), 0) / rows.length) * 100) : 0;

  const groups = useMemo(() => {
    const visible = rows.filter(r => filter === 'all' || r.state === filter);
    const map = new Map();
    for (const r of visible) {
      const k = r.subject_name || q('otherSubjects');
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    }
    return [...map.entries()];
  }, [rows, filter, q]);

  return (
    <div className="h-full overflow-y-auto bg-zinc-50">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 pb-24 sm:px-6 lg:px-10">
        <div className="mb-6 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white lg:p-8">
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15"><Target size={22} /></span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.15em] opacity-80">{q('mastery')}</span>
          </div>
          <p className="max-w-2xl text-sm opacity-90 lg:text-base">{q('masteryIntro')}</p>
        </div>

        {status === 'loading' && (
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white motion-reduce:animate-none" />)}
          </div>
        )}

        {status === 'error' && (
          <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center">
            <p className="mb-5 text-sm text-zinc-600">{q('loadFailed')}</p>
            <button onClick={load} className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"><RotateCcw size={15} /> {q('retry')}</button>
          </div>
        )}

        {status === 'ready' && rows.length === 0 && (
          <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50"><Target size={28} className="text-emerald-600" /></div>
            <div className="mb-1 text-base font-bold text-zinc-900">{q('noMastery')}</div>
            <p className="mb-5 text-sm text-zinc-500">{q('noMasteryDesc')}</p>
            <Link to="/school/mock-exams" className="inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('takeExam')}</Link>
          </div>
        )}

        {status === 'ready' && rows.length > 0 && (
          <>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="col-span-2 rounded-2xl border border-zinc-200 bg-white p-4 sm:col-span-3 lg:col-span-1">
                <div className="text-[11px] font-bold uppercase tracking-wide text-zinc-500">{q('overall')}</div>
                <div className="mt-1 text-3xl font-bold tabular-nums text-zinc-900" dir="ltr">{overall}%</div>
                <div className="text-xs text-zinc-400"><span dir="ltr">{rows.length}</span> {q('skillsTotal')}</div>
              </div>
              {STATES.map(s => (
                <button key={s} onClick={() => setFilter(f => (f === s ? 'all' : s))} aria-pressed={filter === s}
                  className={`rounded-2xl p-4 text-start transition ${CHIP[s]} ${filter === s ? 'ring-2 ring-zinc-900/60' : 'hover:brightness-95'}`}>
                  <div className="text-[11px] font-bold uppercase tracking-wide opacity-75">{q(`st_${s}`)}</div>
                  <div className="mt-1 text-3xl font-bold tabular-nums" dir="ltr">{counts[s] || 0}</div>
                </button>
              ))}
            </div>

            <div className="space-y-6">
              {groups.map(([subject, list]) => (
                <section key={subject} className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                  <h2 className="border-b border-zinc-100 bg-zinc-50 px-5 py-3 text-sm font-bold text-zinc-900" dir="auto">{subject} <span className="ms-1 text-xs font-medium text-zinc-400" dir="ltr">{list.length}</span></h2>
                  <ul className="divide-y divide-zinc-100">
                    {list.map(m => {
                      const pct = Math.round(Number(m.mastery_score || 0) * 100);
                      return (
                        <li key={m.skill_id}>
                          <Link to={`/school/skills/${m.skill_id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-zinc-50 md:grid-cols-[1fr_160px_220px_auto]">
                            <span className="text-sm font-semibold text-zinc-900" dir="auto">{m.title}</span>
                            <span className={`justify-self-start rounded-md px-2 py-0.5 text-xs font-bold md:justify-self-auto ${CHIP[m.state]}`}>{q(`st_${m.state}`)}</span>
                            <span className="order-last col-span-2 flex items-center gap-3 md:order-none md:col-span-1">
                              <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100" dir="ltr"><span className={`block h-full ${BAR[m.state]}`} style={{ width: `${pct}%` }} /></span>
                              <span className="w-36 shrink-0 whitespace-nowrap text-end text-xs tabular-nums text-zinc-500" dir="ltr">{pct}% · {m.evidence_count || 0} {q('evidence')}</span>
                            </span>
                            <Chevron size={16} className="text-zinc-300" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
