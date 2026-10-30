import MockExamProNotice from './MockExamProNotice';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardList, Clock, ListChecks, CheckCircle2, Trophy, History, ArrowLeft, ArrowRight, RotateCcw, GraduationCap } from 'lucide-react';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useWrittenText } from './writtenExamText';
import { useSchoolText } from './schoolText';

const KIND = { mock_exam: 'kindMock', term_exam: 'kindTerm', unit_test: 'kindUnit', quiz: 'kindQuiz' };

export default function MockExamList() {
  const { locale } = useLocale();
  const { q, isAr } = useSchoolText();
  const nav = useNavigate();
  const w = useWrittenText();
  const [books, setBooks] = useState([]);
  const [bookKey, setBookKey] = useState('');
  const [exams, setExams] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const Back = isAr ? ArrowRight : ArrowLeft;

  useSetPageTitle({ title: q('mockExams'), backTo: '/school' });

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [catalog, assessments] = await Promise.all([schoolApi.assessmentBooks(locale), schoolApi.listAssessments(undefined, locale)]);
      setBooks(catalog);
      setExams(assessments);
      setBookKey(current => catalog.some(b => b.key === current) ? current : (catalog.find(b => assessments.some(e => e.book_key === b.key)) || catalog[0])?.key || '');
      setStatus('ready');
    } catch (e) {
      console.error(e);
      setStatus(e.response?.data?.code === 'PRO_REQUIRED' ? 'pro-required' : 'error');
    }
  }, [locale]);
  useEffect(() => { load(); }, [load]);

  if (status === 'loading') {
    return (
      <Shell>
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {[1, 2, 3].map(i => <div key={i} className="h-44 rounded-2xl border border-zinc-200 bg-white animate-pulse motion-reduce:animate-none" />)}
        </div>
      </Shell>
    );
  }

  if (status === 'pro-required') return <Shell><MockExamProNotice /></Shell>;

  if (status === 'error') {
    return (
      <Shell>
        <Notice icon={RotateCcw} title={q('loadFailed')}>
          <button onClick={load} className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('retry')}</button>
        </Notice>
      </Shell>
    );
  }

  if (!books.length) {
    return (
      <Shell>
        <Notice icon={GraduationCap} title={q('enrollFirst')} sub={q('enrollDesc')}>
          <Link to="/school" className="inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('goSchool')}</Link>
        </Notice>
      </Shell>
    );
  }

  const roundOrder = {preliminary:0,first:1,second:2,third:3};
  const visible = exams.filter(e => e.book_key === bookKey).sort((a,b) => (Number(b.exam_year)||0)-(Number(a.exam_year)||0) || (roundOrder[b.round_code]||0)-(roundOrder[a.round_code]||0) || a.id.localeCompare(b.id));
  const done = visible.filter(e => e.completed_count > 0).length;
  const bests = visible.map(e => e.best_percent).filter(v => v != null);
  const best = bests.length ? Math.max(...bests) : null;

  return (
    <Shell>
      <div className="mb-6 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white lg:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15"><ClipboardList size={22} /></span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.15em] opacity-80">{q('mockExams')}</span>
            </div>
            <p className="text-sm opacity-90 lg:text-base">{q('mockIntro')}</p>
          </div>
          <Link to="/school/exam-history" className="inline-flex h-10 items-center gap-2 rounded-lg bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">
            <History size={16} /> {q('history')}
          </Link>
        </div>
        <dl className="mt-6 grid grid-cols-3 gap-3 sm:max-w-xl">
          <Stat label={q('available')} value={visible.length} />
          <Stat label={q('completed')} value={done} />
          <Stat label={q('best')} value={best == null ? '—' : `${best}%`} />
        </dl>
      </div>

      <div role="tablist" aria-label={w('bookExams')} className="mb-6 flex flex-wrap gap-2">
        {books.map(b => <button key={b.key} role="tab" aria-selected={b.key === bookKey} onClick={() => setBookKey(b.key)} className={`rounded-xl border px-4 py-3 text-sm font-semibold ${b.key === bookKey ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-zinc-200 bg-white text-zinc-700'}`}>{b.title}</button>)}
      </div>
      {visible.length === 0 ? (
        <Notice icon={ClipboardList} title={q('noExams')} sub={q('noExamsDesc')} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {visible.map(e => <ExamCard key={e.id} exam={e} q={q} Back={Back} onOpen={() => nav(`/school/mock-exams/${e.id}/runner`)} />)}
        </div>
      )}
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="h-full overflow-y-auto bg-zinc-50">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 pb-24 sm:px-6 lg:px-10">{children}</div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-white/15 px-4 py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{label}</dt>
      <dd className="mt-0.5 text-2xl font-bold tabular-nums" dir="ltr">{value}</dd>
    </div>
  );
}

function Notice({ icon: Icon, title, sub, children }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50"><Icon size={28} className="text-emerald-600" /></div>
      <div className="mb-1 text-base font-bold text-zinc-900">{title}</div>
      {sub && <div className="text-sm text-zinc-500">{sub}</div>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

function ExamCard({ exam: e, q, onOpen }) {
  const title = e.title || e.title_en || e.code;
  const label = e.in_progress ? q('resume') : e.attempt_count > 0 ? q('retake') : q('start');
  return (
    <article className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-emerald-300 hover:shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-500" dir="auto">
          {[q(KIND[e.kind] || 'kindMock'), e.subject_name].filter(Boolean).join(' · ')}
        </span>
        {e.in_progress && <span className="rounded-md bg-warning/10 px-2 py-0.5 text-[10px] font-bold uppercase text-ink">{q('inProgress')}</span>}
        {!e.in_progress && e.best_percent != null && (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700" dir="ltr">
            <Trophy size={11} /> {e.best_percent}%
          </span>
        )}
      </div>
      <h3 className="flex-1 text-lg font-bold leading-snug tracking-tight text-zinc-900" dir="auto">{title}</h3>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-500">
        <span className="inline-flex items-center gap-1.5"><Clock size={14} /> <span dir="ltr">{e.duration_minutes}</span> {q('minutes')}</span>
        {e.question_count > 0 && <span className="inline-flex items-center gap-1.5"><ListChecks size={14} /> <span dir="ltr">{e.question_count}</span> {q('questions')}</span>}
        {e.completed_count > 0 && <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><CheckCircle2 size={14} /> <span dir="ltr">{e.completed_count}</span> {q('attempts')}</span>}
      </div>
      <button onClick={onOpen} className="mt-5 h-11 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700">{label}</button>
    </article>
  );
}
