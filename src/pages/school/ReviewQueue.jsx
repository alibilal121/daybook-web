import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Dumbbell, Play, X, CheckCircle2, XCircle, RotateCcw, ChevronLeft, ChevronRight, PartyPopper } from 'lucide-react';
import { schoolApi } from '../../api/school';
import { getRenderer } from '../../components/school/renderers/registry';
import { useLocale } from '../../contexts/LocaleContext';
import { useSchoolText } from './schoolText';

const MASTERED = 0.85;
const DAY = 86400000;

export default function ReviewQueue() {
  const { locale } = useLocale();
  const { q, isAr } = useSchoolText();
  const [due, setDue] = useState([]);
  const [skills, setSkills] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [session, setSession] = useState(null); // { skill, items, index, feedback, correct, done }
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState('');
  const startedAt = useRef(Date.now());
  const Chevron = isAr ? ChevronLeft : ChevronRight;

  const load = useCallback(async () => {
    try {
      const [d, m] = await Promise.all([schoolApi.reviewDue(locale), schoolApi.myMastery(locale, true)]);
      setDue(Array.isArray(d) ? d : []);
      setSkills(Array.isArray(m) ? m : []);
      setStatus('ready');
    } catch (e) { console.error(e); setStatus('error'); }
  }, [locale]);
  useEffect(() => { setStatus('loading'); load(); }, [load]);

  // Weakest practised skills first; skills already due are listed above, so they are left out here.
  const dueIds = useMemo(() => new Set(due.map(r => r.skill_id)), [due]);
  const strengthen = useMemo(() => skills
    .filter(s => !dueIds.has(s.skill_id) && Number(s.mastery_score || 0) < MASTERED)
    .sort((a, b) => (a.state === 'unseen') - (b.state === 'unseen') || Number(a.mastery_score) - Number(b.mastery_score))
    .slice(0, 12), [skills, dueIds]);

  const start = async (skill) => {
    setBusy(skill.skill_id); setNotice('');
    try {
      const items = await schoolApi.nextItems(skill.skill_id, locale, 5);
      if (!items.length) { setNotice(q('rvNoItems')); return; }
      setSession({ skill, items, index: 0, feedback: null, correct: 0, done: false });
      startedAt.current = Date.now();
    } catch (e) { console.error(e); setNotice(q('loadFailed')); }
    finally { setBusy(null); }
  };

  const onAnswer = async (ans) => {
    const item = session.items[session.index];
    setSession(s => ({ ...s, feedback: ans, correct: s.correct + (ans.is_correct ? 1 : 0) }));
    try {
      await schoolApi.logAttempt({
        item_id: item.id, template_code: item.template_code, is_correct: ans.is_correct, score: ans.score,
        answer_json: ans.answer_json, duration_ms: Date.now() - startedAt.current, difficulty_at_time: item.difficulty,
      });
    } catch (e) { console.error(e); }
  };

  const next = () => {
    if (session.index + 1 >= session.items.length) {
      setSession(s => ({ ...s, done: true }));
      load(); // refresh the lists behind the summary
      return;
    }
    setSession(s => ({ ...s, index: s.index + 1, feedback: null }));
    startedAt.current = Date.now();
  };

  /* ───────── active session ───────── */
  if (session && !session.done) {
    const item = session.items[session.index];
    const Renderer = getRenderer(item.template_code);
    const last = session.index === session.items.length - 1;
    const pct = ((session.index + (session.feedback ? 1 : 0)) / session.items.length) * 100;
    return (
      <Frame>
        <div className="mx-auto max-w-3xl">
          <div className="mb-5 flex items-center gap-3">
            <button onClick={() => setSession(null)} aria-label={q('rvExit')} title={q('rvExit')} className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"><X size={18} /></button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold text-zinc-900" dir="auto">{session.skill.title}</div>
              <div className="text-xs text-zinc-500">{q('rvQuestion')} <span dir="ltr">{session.index + 1} / {session.items.length}</span></div>
            </div>
          </div>
          <div className="mb-5 h-2 overflow-hidden rounded-full bg-zinc-200" dir="ltr"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} /></div>

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8">
            {Renderer ? (
              <Renderer key={`${item.id}-${session.index}`} payload={item.payload} lang={locale} onAnswer={onAnswer} locked={session.feedback !== null} />
            ) : <p className="text-center text-zinc-500">{q('unsupported')}</p>}
          </section>

          {session.feedback && (
            <div role="status" className={`mt-4 flex items-center justify-between gap-3 rounded-2xl border-2 p-4 ${session.feedback.is_correct ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
              <div className={`flex items-center gap-2 font-bold ${session.feedback.is_correct ? 'text-emerald-700' : 'text-rose-700'}`}>
                {session.feedback.is_correct ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                {session.feedback.is_correct ? q('rvCorrect') : q('rvWrong')}
              </div>
              <button onClick={next} className={`h-10 rounded-xl px-6 text-sm font-bold text-white ${session.feedback.is_correct ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
                {last ? q('rvFinish') : q('rvContinue')}
              </button>
            </div>
          )}
        </div>
      </Frame>
    );
  }

  /* ───────── summary ───────── */
  if (session?.done) {
    const total = session.items.length;
    return (
      <Frame>
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600"><PartyPopper size={36} /></div>
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-500">{q('rvDone')}</div>
          <div className="text-sm font-semibold text-zinc-700" dir="auto">{session.skill.title}</div>
          <div className="mt-3 text-5xl font-bold tabular-nums text-zinc-900" dir="ltr">{session.correct}<span className="text-zinc-400">/{total}</span></div>
          <div className="mb-8 mt-1 text-sm text-zinc-500">{q('rvScore')}</div>
          <div className="flex flex-col-reverse justify-center gap-3 sm:flex-row">
            <Link to="/school" className="flex h-11 items-center justify-center rounded-lg border border-zinc-200 px-5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">{q('rvToSchool')}</Link>
            <button onClick={() => setSession(null)} className="h-11 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700">{q('rvAnother')}</button>
          </div>
        </div>
      </Frame>
    );
  }

  /* ───────── lists ───────── */
  if (status === 'loading') {
    return <Frame><div className="grid gap-3 lg:grid-cols-2">{[1, 2, 3, 4].map(i => <div key={i} className="h-24 animate-pulse rounded-2xl border border-zinc-200 bg-white motion-reduce:animate-none" />)}</div></Frame>;
  }
  if (status === 'error') {
    return (
      <Frame>
        <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center">
          <p className="mb-5 text-sm text-zinc-600">{q('loadFailed')}</p>
          <button onClick={() => { setStatus('loading'); load(); }} className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"><RotateCcw size={15} /> {q('retry')}</button>
        </div>
      </Frame>
    );
  }

  return (
    <Frame>
      <div className="mb-6 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white lg:p-8">
        <div className="mb-3 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15"><CalendarClock size={22} /></span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.15em] opacity-80">{q('rvTitle')}</span>
        </div>
        <p className="max-w-2xl text-sm opacity-90 lg:text-base">{q('rvIntro')}</p>
      </div>

      {notice && <p role="alert" className="mb-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm text-orange-800">{notice}</p>}

      <Section icon={CalendarClock} title={q('rvDue')} count={due.length}>
        {due.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center">
            <div className="text-base font-bold text-zinc-900">{q('rvDueEmpty')}</div>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">{q('rvDueEmptyDesc')}</p>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {due.map(r => <SkillCard key={r.skill_id} skill={r} q={q} due busy={busy === r.skill_id} onStart={() => start(r)} Chevron={Chevron} />)}
          </div>
        )}
      </Section>

      <Section icon={Dumbbell} title={q('rvStrengthen')} count={strengthen.length} sub={q('rvStrengthenDesc')}>
        {strengthen.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center">
            <div className="text-base font-bold text-zinc-900">{q('rvNoSkills')}</div>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">{q('rvNoSkillsDesc')}</p>
            <Link to="/school" className="mt-4 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('rvToSchool')}</Link>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {strengthen.map(s => <SkillCard key={s.skill_id} skill={s} q={q} busy={busy === s.skill_id} onStart={() => start(s)} Chevron={Chevron} />)}
          </div>
        )}
      </Section>
    </Frame>
  );
}

function Frame({ children }) {
  return <div className="mx-auto w-full max-w-[1400px] px-4 py-6 pb-24 sm:px-6 lg:px-10">{children}</div>;
}

function Section({ icon: Icon, title, count, sub, children }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center gap-2 px-1">
        <Icon size={16} className="text-zinc-500" />
        <h2 className="text-sm font-bold text-zinc-900">{title}</h2>
        <span className="text-xs tabular-nums text-zinc-400" dir="ltr">{count}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-zinc-200" />
      </div>
      {sub && <p className="-mt-1 mb-3 px-1 text-xs text-zinc-500">{sub}</p>}
      {children}
    </section>
  );
}

function ago(iso, q) {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (!Number.isFinite(t)) return null;
  const d = Math.floor((Date.now() - t) / DAY);
  return d <= 0 ? q('rvToday') : d === 1 ? q('rvDayAgo') : `${d} ${q('rvDaysAgo')}`;
}

function SkillCard({ skill: s, q, due, busy, onStart, Chevron }) {
  const pct = Math.round(Number(s.mastery_score || 0) * 100);
  const last = due ? ago(s.last_review_at, q) : null;
  const overdueDays = due && s.due_at ? Math.floor((Date.now() - new Date(s.due_at).getTime()) / DAY) : 0;
  return (
    <button onClick={onStart} disabled={busy}
      className="group flex w-full items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4 text-start transition hover:border-emerald-300 hover:shadow-sm disabled:opacity-60">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${due ? 'bg-emerald-50 text-emerald-600' : 'bg-zinc-100 text-zinc-500'} transition group-hover:scale-105`}>
        <Play size={20} className="fill-current rtl:-scale-x-100" />
      </span>
      <span className="min-w-0 flex-1">
        {s.subject_name && <span className="block truncate text-[11px] font-bold uppercase tracking-wide text-zinc-400" dir="auto">{s.subject_name}</span>}
        <span className="block truncate text-[15px] font-bold text-zinc-900" dir="auto">{s.title}</span>
        <span className="mt-1.5 flex items-center gap-3">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100" dir="ltr"><span className={`block h-full ${pct >= 85 ? 'bg-emerald-500' : pct >= 60 ? 'bg-blue-500' : 'bg-orange-500'}`} style={{ width: `${pct}%` }} /></span>
          <span className="whitespace-nowrap text-xs tabular-nums text-zinc-500" dir="ltr">{pct}% {q('rvMastery')}</span>
        </span>
        {due && (last || overdueDays > 0) && (
          <span className="mt-1 block text-xs text-zinc-400">
            {last && <>{q('rvReviewedAgo')} {last}</>}{last && overdueDays > 0 && ' · '}{overdueDays > 0 && <span className="text-rose-500">{overdueDays} {q('rvOverdueDays')}</span>}
          </span>
        )}
      </span>
      <Chevron size={18} className="shrink-0 text-zinc-300 group-hover:text-emerald-600" />
    </button>
  );
}
