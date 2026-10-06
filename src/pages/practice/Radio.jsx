import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Radio as RadioIcon, Play, Clock, Headphones, MessageSquare, CheckCircle2, RotateCcw } from 'lucide-react';
import api from '../../api/client';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useRadioText } from './radioText';
import { episodeView } from './radioShape';

export default function Radio() {
  const { q, isAr } = useRadioText();
  const nav = useNavigate();
  const [episodes, setEpisodes] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  const load = useCallback(() => {
    setStatus('loading');
    api.get('/learning/radio/episodes')
      .then((r) => { setEpisodes(Array.isArray(r.data) ? r.data : []); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, []);
  useEffect(load, [load]);

  const views = episodes.map((e) => episodeView(e, isAr));
  useSetPageTitle({
    title: q('radio'),
    subtitle: status === 'ready' ? `${views.length} ${views.length === 1 ? q('episode') : q('episodesN')}` : undefined,
  });

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 lg:p-8 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <RadioIcon size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">{q('listenLearn')}</div>
            </div>
            <h2 className="text-xl lg:text-2xl font-semibold tracking-tight mt-2">{q('immerse')}</h2>
            <p className="text-sm opacity-90 mt-1 max-w-xl">{q('immerseDesc')}</p>
          </div>

          {status === 'ready' && views.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">{q('episodes')}</h3>
              <span className="text-xs font-semibold text-zinc-400 tabular-nums">{views.length}</span>
            </div>
          )}

          {status === 'loading' ? (
            <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-white rounded-2xl border border-zinc-200 animate-pulse" />)}
            </div>
          ) : status === 'error' ? (
            <Empty icon={RotateCcw} title={q('loadFailed')}>
              <button onClick={load} className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">
                {q('retry')}
              </button>
            </Empty>
          ) : views.length === 0 ? (
            <Empty icon={Headphones} title={q('noEpisodes')} sub={q('checkBack')} />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {views.map((ep, i) => (
                <EpisodeCard key={ep.id} ep={ep} index={i + 1} q={q} onClick={() => nav(`/practice/radio/${ep.id}`)} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function Empty({ icon: Icon, title, sub, children }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
        <Icon size={28} className="text-emerald-600" />
      </div>
      <div className="text-base font-bold text-zinc-900 mb-1">{title}</div>
      {sub && <div className="text-sm text-zinc-500 mb-4">{sub}</div>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

function EpisodeCard({ ep, index, q, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl bg-white border border-zinc-200 p-4 lg:p-5 text-start transition-all hover:border-zinc-300 hover:shadow-sm"
    >
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform group-hover:scale-105">
          <Play size={22} className="fill-current rtl:-scale-x-100" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] font-mono font-bold text-zinc-400 tabular-nums">#{String(index).padStart(2, '0')}</span>
            {ep.completed && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                <CheckCircle2 size={10} /> {q('done')}
              </span>
            )}
          </div>
          <div className="truncate text-[15px] font-bold tracking-tight text-zinc-900 mb-1">{ep.title}</div>
          {ep.description && <div className="truncate text-xs text-zinc-500 mb-2">{ep.description}</div>}
          <div className="flex items-center gap-2 flex-wrap">
            {ep.linesCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <MessageSquare size={10} strokeWidth={2.5} /> {ep.linesCount} {q('lines')}
              </span>
            )}
            {ep.seconds > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700" dir="ltr">
                <Clock size={10} strokeWidth={2.5} /> {ep.seconds}s
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
