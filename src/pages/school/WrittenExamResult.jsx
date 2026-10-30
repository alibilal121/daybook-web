import { Link } from 'react-router-dom';
import { useWrittenText } from './writtenExamText';

export default function WrittenExamResult({ result, onRefresh }) {
  const w = useWrittenText();
  const report = result.report;
  const final = report.human || (report.status === 'ai_estimated' ? report.ai : null);
  const score = final?.score;
  return <div dir="rtl" className="h-full overflow-y-auto bg-zinc-50 text-zinc-900">
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 pb-24">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <h1 className="text-xl font-bold">{report.paper?.title || w('title')}</h1>
        <p className="mt-3 font-semibold">{report.status === 'reviewed' ? w('reviewed') : report.status === 'ai_estimated' ? w('estimated') : w('submitted')}</p>
        {score != null && <p className="mt-3 text-3xl font-bold text-emerald-700" dir="ltr">{score} / {result.max_score}</p>}
        {!final && <p className="mt-2 text-sm text-zinc-600">{w('pending')}</p>}
        {report.ai_status === 'running' || report.ai_status === 'pending' ? <p className="mt-2 text-sm">{w('generating')}</p> : null}
        {report.ai_status === 'failed' && <p className="mt-2 text-sm text-amber-800">{w('aiFailed')}</p>}
        {report.human?.feedback && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-emerald-50 p-4 leading-loose">{report.human.feedback}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={onRefresh} className="rounded-xl border px-4 py-2 text-sm font-semibold">{w('refresh')}</button>
          <Link to="/school/mock-exams" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">{w('back')}</Link>
        </div>
      </section>
      {report.ai && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="font-bold">{w('aiFeedback')}</h2>
        <p className="mt-2">{report.ai.score} / {report.ai.max_score}. {w('humanOverride')}</p>
      </section>}
      {(report.paper?.groups || []).map(g => <section key={g.id} className="rounded-2xl border border-zinc-200 bg-white p-5">
        <h2 className="mb-4 font-bold">{g.title}</h2>
        {g.questions.map(q => {
          const ai = report.ai?.feedback?.find(f => f.id === q.id);
          return <div key={q.id} className="mb-5 last:mb-0">
            <h3 className="whitespace-pre-wrap font-semibold leading-loose">{q.text}</h3>
            <p className="mt-2 whitespace-pre-wrap rounded-xl bg-zinc-50 p-3 leading-loose">{report.responses?.[q.id]?.trim() || w('unanswered')}</p>
            {ai && <div className="mt-2 rounded-xl border border-amber-200 p-3">
              <p className="text-sm font-bold">{w('estimate')} {ai.points} / {ai.max_points}</p>
              <p className="mt-2 whitespace-pre-wrap leading-loose">{ai.feedback}</p>
              <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">{w('reference')}</summary><p className="mt-2 whitespace-pre-wrap leading-loose">{ai.reference}</p></details>
            </div>}
          </div>;
        })}
      </section>)}
    </main>
  </div>;
}
