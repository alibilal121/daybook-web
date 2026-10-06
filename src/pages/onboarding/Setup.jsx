import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, GraduationCap, BookOpen, ChevronRight } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { makeUseText } from '../../lib/useText';
import { FLAGS, languageLabel } from '../../i18n/languages';
import { SETUP_TEXT } from './setupText';
import { refreshSetupStatus, patchSetupStatus, useSetupStatus } from '../../lib/setupStatus';

const useText = makeUseText(SETUP_TEXT, 'setup');
const LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'];
const GOALS = [25, 50, 100, 200, 300];
const fill = (s, vars = {}) => Object.entries(vars).reduce((o, [k, v]) => o.split(`{${k}}`).join(v), s);

function Card({ on, onClick, title, sub, icon, right }) {
  return (
    <button onClick={onClick} role="radio" aria-checked={!!on}
      className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-start transition-all ${on ? 'border-emerald-600 bg-emerald-50' : 'border-zinc-200 bg-white hover:border-zinc-300'}`}>
      {icon && <span className="shrink-0 text-3xl">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block text-base font-semibold ${on ? 'text-emerald-900' : 'text-zinc-900'}`}>{title}</span>
        {sub && <span className="mt-0.5 block text-sm text-zinc-500">{sub}</span>}
      </span>
      {right}
      {on && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"><Check size={14} strokeWidth={3} /></span>}
    </button>
  );
}

export default function Setup() {
  const { lang, learningLang, setLearningLang, setLearningCourseId, availableLanguages } = useLocale();
  const { q } = useText();
  const nav = useNavigate();
  const setupStatus = useSetupStatus();
  const returning = !!setupStatus?.setupComplete; // new device, same account: only the language is needed
  const isAr = lang === 'ar';
  const hadLanguage = useRef(!!learningLang);
  const [step, setStep] = useState(learningLang ? 'school' : 'language');
  const [language, setLanguage] = useState(learningLang || null);
  const [courseId, setCourseId] = useState(null);
  const [mode, setMode] = useState(null);           // 'student' | 'none'
  const [grades, setGrades] = useState([]);
  const [branches, setBranches] = useState([]);
  const [gradeId, setGradeId] = useState(null);
  const [level, setLevel] = useState(null);
  const [test, setTest] = useState(null);            // { questions, i, answers }
  const [result, setResult] = useState(null);
  const [goal, setGoal] = useState(50);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const steps = useMemo(() => returning ? ['language'] : [...(hadLanguage.current ? [] : ['language']), 'school', ...(mode === 'student' ? ['grade'] : []), 'level', 'goal'], [mode, returning]);
  const stepNo = Math.max(1, steps.indexOf(step === 'branch' ? 'grade' : step === 'test' ? 'level' : step) + 1);
  const langName = language ? languageLabel(language, lang) : '';

  // Find the course for the chosen language (English names are the stable keys).
  useEffect(() => {
    if (!language) return;
    api.get('/learning/courses', { params: { lang: 'en' } })
      .then((r) => { const c = (r.data || []).find((x) => x.language === language); setCourseId(c?.id || null); })
      .catch(() => setCourseId(null));
  }, [language]);

  useEffect(() => {
    if (step !== 'grade' || grades.length) return;
    api.get('/school/grades', { params: { lang } }).then((r) => setGrades(r.data || [])).catch(() => setError(true));
  }, [step, grades.length, lang]);

  const fail = () => { setError(true); setBusy(false); };
  const run = async (fn) => { setBusy(true); setError(false); try { await fn(); } catch { fail(); return; } setBusy(false); };

  const saveLanguage = () => run(async () => {
    setLearningLang(language);
    if (courseId) { setLearningCourseId(courseId); }
    if (returning) { nav(courseId ? `/learn/${courseId}` : '/learn', { replace: true }); return; }
    setStep('school');
  });

  const saveSchool = () => run(async () => {
    if (mode === 'none') {
      await api.post('/onboarding/school', { mode: 'none' });
      patchSetupStatus({ schoolMode: 'none' });
      setStep('level');
    } else setStep('grade');
  });

  const pickGrade = async (g) => {
    setGradeId(g.id);
    try {
      const r = await api.get('/school/branches', { params: { grade_id: g.id, lang } });
      const list = r.data || [];
      if (list.length) { setBranches(list); setStep('branch'); return; }
    } catch { /* grades without branches are the common case */ }
    saveGrade(g.id, null);
  };
  const saveGrade = (gid, bid) => run(async () => {
    await api.post('/onboarding/school', { mode: 'student', gradeId: gid, branchId: bid });
    patchSetupStatus({ schoolMode: 'student' });
    setStep('level');
  });

  const saveLevel = (lv) => run(async () => {
    if (courseId) await api.post('/onboarding/level', { courseId, level: lv });
    setLevel(lv); setStep('goal');
  });

  const startTest = () => run(async () => {
    const r = await api.get('/onboarding/placement', { params: { courseId } });
    const questions = r.data?.questions || [];
    setTest({ questions, i: 0, answers: [] });
    setResult(null);
    setStep('test');
  });
  const answerTest = async (answer) => {
    const cur = test.questions[test.i];
    const answers = answer == null ? test.answers : [...test.answers, { exerciseId: cur.id, answer }];
    if (test.i + 1 < test.questions.length) { setTest({ ...test, i: test.i + 1, answers }); return; }
    setTest({ ...test, answers });
    await run(async () => {
      if (!answers.length) { setResult({ level: 'beginner', correct: 0, total: test.questions.length }); return; }
      const r = await api.post('/onboarding/placement', { courseId, answers });
      setResult({ ...r.data, total: test.questions.length });
    });
  };

  const finish = () => run(async () => {
    await api.post('/onboarding/weekly-goal', { words: goal });
    await api.post('/onboarding/complete');
    patchSetupStatus({ setupComplete: true, weeklyWordGoal: goal });
    refreshSetupStatus();
    nav(courseId ? `/learn/${courseId}` : '/learn', { replace: true });
  });

  const langs = availableLanguages.length > 0 ? availableLanguages : ['Chinese', 'Spanish', 'French'];
  const Next = ({ onClick, disabled, label }) => (
    <button onClick={onClick} disabled={disabled || busy}
      className="mt-8 h-12 w-full rounded-lg bg-emerald-600 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:pointer-events-none disabled:opacity-40">
      {busy ? q('saving') : label || q('next')}
    </button>
  );
  const head = (title, sub) => (
    <div className="mb-8 text-center">
      <div className="mx-auto mb-3 h-1.5 max-w-[220px] overflow-hidden rounded-full bg-zinc-200"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(stepNo / steps.length) * 100}%` }} /></div>
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">{fill(q('step'), { n: stepNo, total: steps.length })}</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
      {sub && <p className="mt-2 text-sm text-zinc-500">{sub}</p>}
    </div>
  );

  const cur = test?.questions?.[test.i];
  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-xl px-6 py-12">
        {step === 'language' && <>
          {head(q('langTitle'), q('langSub'))}
          <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup">
            {langs.map((n) => <Card key={n} on={language === n} onClick={() => setLanguage(n)} icon={FLAGS[n] || '🌐'} title={languageLabel(n, lang)} />)}
          </div>
          <Next onClick={saveLanguage} disabled={!language} />
        </>}

        {step === 'school' && <>
          {head(q('schoolTitle'), q('schoolSub'))}
          <div className="grid gap-2.5" role="radiogroup">
            <Card on={mode === 'student'} onClick={() => setMode('student')} icon={<GraduationCap size={30} className="text-emerald-700" />} title={q('schoolYes')} sub={q('schoolYesSub')} />
            <Card on={mode === 'none'} onClick={() => setMode('none')} icon={<BookOpen size={30} className="text-emerald-700" />} title={q('schoolNo')} sub={q('schoolNoSub')} />
          </div>
          <Next onClick={saveSchool} disabled={!mode} />
        </>}

        {step === 'grade' && <>
          {head(q('gradeTitle'))}
          <div className="grid gap-2" role="list">
            {grades.map((g) => <Card key={g.id} on={gradeId === g.id} onClick={() => pickGrade(g)} title={isAr ? g.name_ar || g.name_en : g.name_en || g.name_ar} right={<ChevronRight size={16} className="text-zinc-300 rtl:rotate-180" />} />)}
          </div>
        </>}

        {step === 'branch' && <>
          {head(q('branchTitle'))}
          <div className="grid gap-2">
            {branches.map((b) => <Card key={b.id} onClick={() => saveGrade(gradeId, b.id)} title={isAr ? b.name_ar || b.name_en : b.name_en || b.name_ar} right={<ChevronRight size={16} className="text-zinc-300 rtl:rotate-180" />} />)}
          </div>
        </>}

        {step === 'level' && <>
          {head(fill(q('levelTitle'), { lang: langName }), q('levelSub'))}
          <div className="grid gap-2.5" role="radiogroup">
            {LEVELS.map((L) => <Card key={L} on={level === L.toLowerCase()} onClick={() => saveLevel(L.toLowerCase())} title={fill(q(`lv${L}`), { lang: langName })} sub={q(`lv${L}Sub`)} />)}
          </div>
          {courseId && <button onClick={startTest} disabled={busy} className="mt-6 w-full text-center text-sm font-medium text-emerald-700 underline underline-offset-4">{q('takeTest')}</button>}
        </>}

        {step === 'test' && <>
          {head(q('testTitle'), result ? null : fill(q('testSub'), { n: Math.min((test?.i || 0) + 1, test?.questions.length || 1), total: test?.questions.length || 0 }))}
          {!test?.questions.length ? <>
            <p className="text-center text-sm text-zinc-600">{q('testEmpty')}</p>
            <Next onClick={() => setStep('level')} label={q('back')} />
          </> : result ? <>
            <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-6 text-center">
              <p className="text-lg font-semibold text-emerald-900">{fill(q('testResult'), { level: q(`level${result.level[0].toUpperCase()}${result.level.slice(1)}`) })}</p>
              <p className="mt-1 text-sm text-emerald-800">{fill(q('testScore'), { correct: result.correct, total: result.total })}</p>
            </div>
            <Next onClick={() => { setLevel(result.level); setStep('goal'); }} />
          </> : cur && <>
            <p dir="auto" className="mb-4 rounded-xl bg-white p-4 text-lg font-medium text-zinc-900 shadow-sm">{cur.question}</p>
            <div className="grid gap-2">{cur.options.map((o) => <button key={o} onClick={() => answerTest(o)} dir="auto" disabled={busy} className="rounded-xl border-2 border-zinc-200 bg-white p-3.5 text-start text-base font-medium text-zinc-800 hover:border-emerald-400">{o}</button>)}</div>
            <button onClick={() => answerTest(null)} disabled={busy} className="mt-5 w-full text-center text-sm text-zinc-500 underline underline-offset-4">{q('skipQ')}</button>
          </>}
        </>}

        {step === 'goal' && <>
          {head(q('goalTitle'), q('goalSub'))}
          <div className="grid gap-2.5" role="radiogroup">
            {GOALS.map((n) => <Card key={n} on={goal === n} onClick={() => setGoal(n)} title={fill(q('perWeek'), { n })} sub={`${q(`goal${n}`)} · ${fill(q('perDay'), { n: Math.ceil(n / 7) })}`} />)}
          </div>
          <Next onClick={finish} label={q('finish')} />
        </>}

        {error && <p role="alert" className="mt-4 text-center text-sm text-red-600">{q('failed')}</p>}
        {(step === 'school' || step === 'level' || step === 'goal' || step === 'grade' || step === 'branch') && step !== (hadLanguage.current ? 'school' : 'language') && !busy && (
          <button onClick={() => setStep(step === 'branch' ? 'grade' : step === 'grade' ? 'school' : step === 'level' ? (mode === 'student' ? 'grade' : 'school') : 'level')} className="mt-3 w-full text-center text-sm text-zinc-500">{q('back')}</button>
        )}
      </div>
    </div>
  );
}
