import MockExamProNotice from './MockExamProNotice';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Clock, Flag, ChevronLeft, ChevronRight, X, TriangleAlert, Check } from 'lucide-react';
import { schoolApi } from '../../api/school';
import { getRenderer } from '../../components/school/renderers/registry';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useWrittenText } from './writtenExamText';
import { useSchoolText } from './schoolText';

const SAVE_DELAY_MS = 800;

export default function MockExamRunner() {
  const { assessmentId } = useParams();
  const { locale } = useLocale();
  const { q, isAr } = useSchoolText();
  const nav = useNavigate();
  const w = useWrittenText();

  const [attempt, setAttempt] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error | empty
  const [errorMsg, setErrorMsg] = useState('');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // itemId -> { answer_json, is_correct }
  const [flagged, setFlagged] = useState(() => new Set());
  const [remaining, setRemaining] = useState(0);
  const [dialog, setDialog] = useState(null); // 'leave' | 'submit' | null
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [saveState, setSaveState] = useState('idle'); // idle | saved | failed
  const endsAt = useRef(0);
  const answersRef = useRef({});
  const attemptRef = useRef(null);
  const saveTimer = useRef(null);
  const submittedRef = useRef(false);
  const saveFails = useRef(0);

  useSetPageTitle({ title: attempt?.assessment_title || q('mockExams') });

  // ── Start (or resume) the attempt ──
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const started = await schoolApi.startAssessment(assessmentId);
        const a = await schoolApi.getAttempt(started.attempt_id, locale);
        if (!live) return;
        const total = (a.duration_minutes || 60) * 60 * 1000;
        let left = total;
        if (started.resumed) {
          // Trust the server clock only when it is plausible (guards against DB/app timezone skew).
          const elapsed = new Date(a.server_now).getTime() - new Date(a.started_at).getTime();
          if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= total + 60000) left = Math.max(0, total - elapsed);
        }
        endsAt.current = Date.now() + left;
        const saved = {};
        for (const s of a.answers || []) if (s?.item_id && Object.keys(s.answer_json || {}).length) saved[s.item_id] = { answer_json: s.answer_json };
        answersRef.current = saved;
        attemptRef.current = a;
        setAnswers(saved);
        setAttempt(a);
        setRemaining(Math.ceil(left / 1000));
        setStatus((a.items || []).length ? 'ready' : 'empty');
      } catch (e) {
        if (!live) return;
        setErrorMsg(e.response?.data?.error || e.message || '');
        setStatus(e.response?.data?.code === 'PRO_REQUIRED' ? 'pro-required' : 'error');
      }
    })();
    return () => { live = false; clearTimeout(saveTimer.current); };
  }, [assessmentId, locale]);

  // ── Autosave ──
  const flush = useCallback(async () => {
    const a = attemptRef.current;
    if (!a || submittedRef.current) return true;
    try {
      const body = Object.entries(answersRef.current).map(([item_id, v]) => ({ item_id, answer_json: v.answer_json }));
      await schoolApi.saveProgress(a.attempt_id, body);
      saveFails.current = 0;
      setSaveState('saved');
      return true;
    } catch {
      setSaveState('failed');
      if (++saveFails.current <= 5) saveTimer.current = setTimeout(flush, 4000);
      return false;
    }
  }, []);

  useEffect(() => {
    const back = () => {
      if (submitting || leaving) return;
      if (status === 'ready') setDialog('leave');
      else nav('/school/mock-exams');
    };
    window.addEventListener('erydu:exam-back', back);
    return () => window.removeEventListener('erydu:exam-back', back);
  }, [submitting, leaving, status, nav]);

  const leave = async () => {
    if (leaving || submitting) return;
    setLeaving(true);
    clearTimeout(saveTimer.current);
    const saved = await flush();
    setLeaving(false);
    if (saved) nav('/school/mock-exams');
  };

  const record = (itemId, payload) => {
    answersRef.current = { ...answersRef.current, [itemId]: payload };
    setAnswers(answersRef.current);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  // ── Submit ──
  const submit = useCallback(async (auto = false) => {
    const a = attemptRef.current;
    if (!a || submittedRef.current) return;
    submittedRef.current = true;
    clearTimeout(saveTimer.current);
    setSubmitting(true); setSubmitError(''); setDialog(auto ? null : 'submit');
    try {
      const payload = (a.items || []).map(it => ({ item_id: it.id, answer_json: answersRef.current[it.id]?.answer_json || {} }));
      const result = await schoolApi.submitAttempt(a.attempt_id, payload, locale);
      nav(`/school/mock-exams/${assessmentId}/result`, { replace: true, state: { result, attempt_id: a.attempt_id } });
    } catch (e) {
      submittedRef.current = false;
      setSubmitting(false);
      setSubmitError(e.response?.data?.error || q('submitFailed'));
      if (auto) setDialog('submit');
    }
  }, [assessmentId, locale, nav, q]);

  // ── Timer (derived from a fixed end time, so it cannot drift) ──
  useEffect(() => {
    if (status !== 'ready') return undefined;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) { clearInterval(id); submit(true); }
    }, 500);
    return () => clearInterval(id);
  }, [status, submit]);

  const items = attempt?.items || [];
  const goTo = useCallback((i) => setIndex(Math.max(0, Math.min(items.length - 1, i))), [items.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (dialog || /input|textarea|select/i.test(e.target?.tagName || '')) return;
      if (e.key === 'ArrowRight') goTo(index + (isAr ? -1 : 1));
      if (e.key === 'ArrowLeft') goTo(index + (isAr ? 1 : -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, index, isAr, goTo]);

  const toggleFlag = (id) => setFlagged(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  /* ───────── states ───────── */
  if (status === 'pro-required') return <Frame><MockExamProNotice /></Frame>;

  if (status === 'loading') {
    return <Frame><div className="mx-auto max-w-md pt-24 text-center text-sm text-zinc-500">{q('examLoading')}</div></Frame>;
  }
  if (status === 'error' || status === 'empty') {
    return (
      <Frame>
        <div className="mx-auto mt-16 max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center">
          <TriangleAlert className="mx-auto mb-3 text-warning" size={32} />
          <div className="text-base font-bold text-zinc-900">{status === 'empty' ? q('noItems') : (errorMsg || q('loadFailed'))}</div>
          <Link to="/school/mock-exams" className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('backToExams')}</Link>
        </div>
      </Frame>
    );
  }

  const item = items[index];
  const Renderer = getRenderer(item.template_code);
  const writtenPaper = item.template_code === 'written_paper';
  const answered = items.filter(it => it.template_code === 'written_paper' ? Object.values(answers[it.id]?.answer_json?.responses || {}).some(v => typeof v === 'string' && v.trim()) : !!answers[it.id]).length;
  const requiredAnswers = writtenPaper ? item.payload.groups.reduce((n,g) => n + g.answer_count, 0) : items.length;
  const shownAnswered = writtenPaper ? item.payload.groups.reduce((n,g) => n + Math.min(g.answer_count, g.questions.filter(question => answers[item.id]?.answer_json?.responses?.[question.id]?.trim()).length), 0) : answered;
  const unanswered = requiredAnswers - shownAnswered;
  const flaggedCount = [...flagged].filter(id => items.some(it => it.id === id)).length;
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const low = remaining < 300;
  const isLast = index === items.length - 1;
  const Prev = isAr ? ChevronRight : ChevronLeft;
  const Next = isAr ? ChevronLeft : ChevronRight;

  return (
    <Frame>
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
          <button onClick={() => setDialog('leave')} aria-label={q('leave')} className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"><X size={18} /></button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-zinc-900" dir="auto">{attempt.assessment_title}</div>
            <div className="text-xs text-zinc-500 tabular-nums">
              <span dir="ltr">{shownAnswered} / {requiredAnswers}</span> {q('answered')}
              {saveState !== 'idle' && <span className={`ms-2 ${saveState === 'failed' ? 'text-ink' : 'text-emerald-600'}`}>· {saveState === 'failed' ? q('saveFailed') : q('saved')}</span>}
            </div>
          </div>
          <div role="timer" aria-label={q('timeLeft')} className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-lg font-bold tabular-nums ${low ? 'animate-pulse bg-rose-50 text-rose-600 motion-reduce:animate-none' : 'bg-zinc-100 text-zinc-900'}`} dir="ltr">
            <Clock size={16} /> {mm}:{ss}
          </div>
          <button onClick={() => setDialog('submit')} disabled={submitting} className="hidden h-10 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40 sm:block">{q('submit')}</button>
        </div>
        <div className="h-1 bg-zinc-100" dir="ltr"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(shownAnswered / requiredAnswers) * 100}%` }} /></div>
      </header>

      <div className={`mx-auto grid max-w-[1200px] gap-6 px-4 py-6 pb-28 sm:px-6 ${writtenPaper ? '' : 'lg:grid-cols-[1fr_300px]'} lg:px-10 lg:pb-10`}>
        {/* Question */}
        <main>
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-zinc-400">{writtenPaper ? w('originalPaper') : <>{q('question')} <span dir="ltr">{index + 1}</span> {q('of')} <span dir="ltr">{items.length}</span></>}</span>
              <button onClick={() => toggleFlag(item.id)} aria-pressed={flagged.has(item.id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold ${flagged.has(item.id) ? 'bg-warning/10 text-ink' : 'text-zinc-500 hover:bg-zinc-100'}`}>
                <Flag size={13} className={flagged.has(item.id) ? 'fill-current' : ''} /> {flagged.has(item.id) ? q('unflag') : q('flag')}
              </button>
            </div>
            {Renderer ? (
              <Renderer key={item.id} payload={item.payload} lang={locale} examMode locked={false}
                initialAnswer={answers[item.id]?.answer_json}
                onAnswer={(a) => record(item.id, a)} />
            ) : <div className="p-6 text-center text-zinc-500">{q('unsupported')}</div>}
          </section>

          <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white p-3 lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0">
            <div className="mx-auto flex max-w-[1200px] gap-3">
              <button onClick={() => goTo(index - 1)} disabled={index === 0} className="inline-flex h-12 items-center gap-1 rounded-xl border-2 border-zinc-200 bg-white px-5 font-bold text-zinc-800 hover:bg-zinc-50 disabled:opacity-30"><Prev size={18} /> {q('prev')}</button>
              {isLast ? (
                <button onClick={() => setDialog('submit')} className="h-12 flex-1 rounded-xl bg-emerald-600 font-bold text-white hover:bg-emerald-700">{q('submit')}</button>
              ) : (
                <button onClick={() => goTo(index + 1)} className="inline-flex h-12 flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 font-bold text-white hover:bg-emerald-700">{q('next')} <Next size={18} /></button>
              )}
            </div>
          </nav>
          {!writtenPaper && <p className="mt-4 hidden text-center text-xs text-zinc-400 lg:block">{q('tip')}</p>}
        </main>

        {/* Navigator */}
        {!writtenPaper && <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-zinc-500">{q('navigator')}</h2>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 lg:grid-cols-5" dir="ltr">
            {items.map((it, i) => {
              const done = !!answers[it.id];
              const flag = flagged.has(it.id);
              return (
                <button key={it.id} onClick={() => goTo(i)} aria-label={`${q('question')} ${i + 1}`} aria-current={i === index ? 'true' : undefined}
                  className={`relative h-10 rounded-lg text-sm font-bold transition ${i === index ? 'bg-emerald-600 text-white ring-2 ring-emerald-300' : done ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'}`}>
                  {i + 1}
                  {flag && <span className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-warning ring-2 ring-white" />}
                </button>
              );
            })}
          </div>
          <ul className="mt-4 space-y-1.5 text-xs text-zinc-500">
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-100" /> {q('legendAnswered')}</li>
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-zinc-100" /> {q('legendOpen')}</li>
            <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-warning" /> {q('legendFlagged')}</li>
          </ul>
          <button onClick={() => setDialog('submit')} disabled={submitting} className="mt-5 hidden h-11 w-full rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40 lg:block">{q('submit')}</button>
        </aside>}
      </div>



      {dialog === 'leave' && (
        <Modal title={q('leaveTitle')}>
          <p className="text-sm text-zinc-600">{q('leaveDesc')}</p>
          {saveState === 'failed' && <p role="alert" className="mt-3 text-sm text-rose-600">{q('saveFailed')}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button disabled={leaving} onClick={() => setDialog(null)} className="h-10 rounded-lg border border-zinc-200 px-4 text-sm font-semibold">{q('stay')}</button>
            <button disabled={leaving} onClick={leave} className="h-10 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white">{q('leave')}</button>
          </div>
        </Modal>
      )}

      {dialog === 'submit' && (
        <Modal title={q('submitTitle')}>
          <div className="space-y-1.5 text-sm text-zinc-700">
            {unanswered > 0 && <p className="flex items-center gap-2 text-ink"><TriangleAlert size={16} /> {q('unansweredWarn')} <b dir="ltr">{unanswered}</b></p>}
            {flaggedCount > 0 && <p className="flex items-center gap-2 text-ink"><Flag size={16} /> {q('flaggedWarn')} <b dir="ltr">{flaggedCount}</b></p>}
            {unanswered === 0 && flaggedCount === 0 && <p className="flex items-center gap-2 text-emerald-700"><Check size={16} /> <span dir="ltr">{shownAnswered} / {requiredAnswers}</span> {q('answered')}</p>}
            <p className="text-zinc-500">{q('submitDesc')}</p>
            {submitError && <p role="alert" className="text-rose-600">{submitError}</p>}
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={() => setDialog(null)} disabled={submitting} className="h-10 rounded-lg border border-zinc-200 px-4 text-sm font-semibold disabled:opacity-40">{q('keepWorking')}</button>
            <button onClick={() => submit(false)} disabled={submitting} className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40">{submitting ? q('submitting') : q('submitNow')}</button>
          </div>
        </Modal>
      )}
    </Frame>
  );
}

function Frame({ children }) {
  return <div className="h-full overflow-y-auto bg-zinc-50">{children}</div>;
}

function Modal({ title, children }) {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-zinc-900/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        {title && <h2 className="mb-3 text-lg font-bold text-zinc-900">{title}</h2>}
        {children}
      </div>
    </div>
  );
}
