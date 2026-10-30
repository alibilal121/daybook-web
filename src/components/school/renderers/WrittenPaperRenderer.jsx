import { useState } from 'react';
import { useWrittenText } from '../../../pages/school/writtenExamText';

export default function WrittenPaperRenderer({ payload, initialAnswer = {}, onAnswer, locked = false }) {
  const w = useWrittenText();
  const sources = payload.source_images?.length ? payload.source_images : [payload.source_image].filter(Boolean);
  const [answers, setAnswers] = useState(initialAnswer.responses || {});
  const update = (id, text) => {
    const next = { ...answers, [id]: text };
    setAnswers(next);
    onAnswer?.({ answer_json: { responses: next } });
  };
  return <div dir="rtl" className="space-y-6 text-start">
    <div className="rounded-xl border border-emerald-200 bg-zinc-50 p-4 text-sm text-zinc-900">
      <p className="font-semibold">{payload.title}</p>
      <p className="mt-2 whitespace-pre-wrap">{payload.instructions}</p>
      <p className="mt-2">{w('intro')}</p>
    </div>
    {sources.length > 0 && <details open className="rounded-xl border border-zinc-200 p-4">
      <summary className="cursor-pointer font-semibold">{w('showOriginal')}</summary>
      {sources.map((url,index)=><div key={url}>
        <a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 block text-sm text-emerald-700 underline">{w('fullImage')}{sources.length>1?` (${index+1}/${sources.length})`:''}</a>
        <img src={url} alt={`${w('originalPaper')} ${index+1}`} loading={index?'lazy':'eager'} className="mt-3 h-auto w-full rounded-lg" />
      </div>)}
    </details>}
    {(payload.groups || []).map(group => {
      const count = group.questions.filter(q => answers[q.id]?.trim()).length;
      const excess = count > group.answer_count;
      return <section key={group.id} className="overflow-hidden rounded-xl border border-zinc-200">
        <header className="bg-zinc-50 p-4">
          <h3 className="font-bold text-zinc-900">{group.title}</h3>
          {group.questions.some(q => q.points != null) ? <p className={`mt-1 text-sm ${excess ? 'text-rose-700' : 'text-zinc-600'}`}>{w('answer')} {group.answer_count} {w('of')} {group.questions.length} — {count} {w('written')}{excess ? `؛ ${w('removeExtra')}` : ''}</p> : <p className="mt-1 text-sm text-zinc-600">{w('followOriginal')}</p>}
        </header>
        <div className="space-y-5 p-4">{group.questions.map(q => <div key={q.id}>
          <label htmlFor={`written-${q.id}`} className="block whitespace-pre-wrap font-semibold leading-loose text-zinc-900">{q.text}{q.points != null && <span className="ms-2 text-sm font-normal text-zinc-500">({q.points} {w('points')})</span>}</label>
          <textarea id={`written-${q.id}`} value={answers[q.id] || ''} onChange={e => update(q.id, e.target.value)} disabled={locked} maxLength={12000} rows={6} placeholder={w('writeAnswer')} className="mt-2 w-full resize-y rounded-xl border border-zinc-300 bg-white p-3 text-base leading-loose text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-200" />
        </div>)}</div>
      </section>;
    })}
  </div>;
}
