import { MatchingTask } from './LessonTasks';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';
import { schoolLessonLabels } from '../../lib/schoolLessonText';
const keyOf = r => JSON.stringify([r.lesson_id, r.task_id]);

export default function BookMistakes() {
  const { lang, locale } = useLocale(), l = schoolLessonLabels(locale || lang);
  const [rows, setRows] = useState([]), [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false), [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState({}), [errors, setErrors] = useState({});
  const inFlight = useRef(false), mounted = useRef(false);
  const load = async () => {
    setLoading(true);
    try {
      const result = await schoolApi.bookMistakes();
      if (mounted.current) { setRows(result); setLoadError(false); }
    } catch { if (mounted.current) setLoadError(true); }
    finally { if (mounted.current) setLoading(false); }
  };
  useEffect(() => { mounted.current = true; load(); return () => { mounted.current = false; }; }, []);
  const answer = async (r, value) => {
    if (inFlight.current) return;
    const key = keyOf(r); inFlight.current = true; setBusy(key);
    setErrors(e => ({ ...e, [key]: false }));
    try {
      const result = await schoolApi.saveLessonTask(r.lesson_id, r.task_id, { answer: value });
      if (!mounted.current) return;
      setFeedback(f => ({ ...f, [key]: result.feedback }));
      setRows(list => list.map(row => keyOf(row) === key ? { ...row, user_answer: value } : row));
      // Keep a corrected question visible until its explanation is read.
    } catch { if (mounted.current) setErrors(e => ({ ...e, [key]: true })); }
    finally { inFlight.current = false; if (mounted.current) setBusy(null); }
  };
  return <section className="mx-auto max-w-5xl p-4 sm:p-6" aria-labelledby="book-mistakes-title">
    <h2 id="book-mistakes-title" className="mb-3 text-xl font-bold text-ink">{l.mistakes}</h2>
    {loading && <p role="status" className="text-slate">{l.loading}</p>}
    {loadError && <p role="alert">{l.saveError}<button className="m-2 rounded border p-2" onClick={load}>{l.retry}</button></p>}
    {!loading && !loadError && !rows.length && <p className="text-slate">{l.empty}</p>}
    <div className="grid gap-4">{rows.map(r => {
      const key = keyOf(r), f = feedback[key], solved = f?.is_correct === true;
      return <article key={key} className="rounded-2xl border border-line bg-surface p-4 text-ink">
        <p className="mb-2 text-sm text-slate">{r.lesson_title}</p><h3 className="mb-3 font-bold">{r.question}</h3>
        <div className="flex flex-wrap gap-2">
          {r.questionType === 'choice' ? r.options.map((o, i) => <button key={i} type="button" aria-pressed={r.user_answer?.picked === i} className="rounded-xl border border-line px-4 py-3 hover:bg-raised focus-visible:outline" disabled={busy !== null || solved} onClick={() => answer(r, { picked: i })}>{o}</button>) :
            r.questionType === 'boolean' ? [true, false].map(v => <button key={String(v)} type="button" aria-pressed={r.user_answer?.picked === v} className="rounded-xl border border-line px-4 py-3" disabled={busy !== null || solved} onClick={() => answer(r, { picked: v })}>{v ? l.true : l.false}</button>) :
              r.questionType === 'matching' ? <MatchingTask task={{ ...r, answer: r.user_answer }} labels={l} disabled={busy !== null || solved} onSubmit={a => answer(r, a)} /> : null}
        </div>
        {busy === key && <p role="status" className="mt-2">{l.saving}</p>}
        {errors[key] && <p role="alert" className="mt-2 text-rose-600">{l.saveError}</p>}
        {f && <p role="status" className={`mt-2 ${solved ? 'text-emerald-600' : 'text-rose-600'}`}>{solved ? l.correct : l.wrong}{f.explanation ? ` · ${f.explanation}` : ''}</p>}
        {solved && <button type="button" className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-white" onClick={() => setRows(list => list.filter(row => keyOf(row) !== key))}>{l.continueReview}</button>}
        <Link className="ms-3 mt-3 inline-block underline" to={'/school/lessons/' + r.lesson_id + '?task=' + encodeURIComponent(r.task_id)}>{l.openLesson}</Link>
      </article>;
    })}</div>
  </section>;
}
