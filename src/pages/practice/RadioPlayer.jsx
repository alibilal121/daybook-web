import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Play, Pause, SkipBack, SkipForward, Volume2, RotateCcw, Headphones, CheckCircle2, Sparkles,
} from 'lucide-react';
import api from '../../api/client';
import { useRecordedAudio } from '../../components/lesson/useRecordedAudio';
import { recordingUrl } from '../../lib/optionAudio';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useRadioText } from './radioText';
import { episodeView, lineView } from './radioShape';

const pref = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v === '1'; } catch { return fallback; }
};
const setPref = (key, on) => { try { localStorage.setItem(key, on ? '1' : '0'); } catch { /* ignore */ } };

export default function RadioPlayer() {
  const { q, isAr } = useRadioText();
  const { id } = useParams();
  const nav = useNavigate();

  const [raw, setRaw] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [current, setCurrent] = useState(0);
  const [showTr, setShowTr] = useState(() => pref('radio-show-translation', true));
  const [showRoman, setShowRoman] = useState(() => pref('radio-show-roman', true));
  const [done, setDone] = useState(false);
  const [xp, setXp] = useState(null);
  const recordings = useRecordedAudio(id);
  const activeRef = useRef(null);
  const run = useRef(0);

  const ep = raw ? episodeView(raw, isAr) : null;
  const lines = (raw?.lines || []).map((l) => lineView(l, isAr));
  const hasRoman = lines.some((l) => l.roman);
  const hasTr = lines.some((l) => l.translation);
  const playing = recordings.playing;

  useSetPageTitle({ title: ep?.title || q('radio'), backTo: '/practice/radio' });

  useEffect(() => {
    let live = true;
    setStatus('loading'); setCurrent(0); setDone(false); setXp(null);
    api.get(`/learning/radio/episodes/${id}`)
      .then((r) => {
        if (!live) return;
        setRaw(r.data);
        setDone(r.data?.completed === true);
        const last = Number(r.data?.lastLineIndex) || 0;
        setCurrent(last > 0 && last < (r.data?.lines?.length || 0) ? last : 0);
        setStatus('ready');
      })
      .catch(() => live && setStatus('error'));
    return () => { live = false; run.current++; };
  }, [id]);

  const complete = useCallback(async () => {
    if (done) return;
    setDone(true);
    try {
      const r = await api.post(`/learning/radio/episodes/${id}/complete`);
      setXp(r.data?.xpGained ?? 0);
    } catch { setDone(false); }
  }, [id, done]);

  // Play line i, then continue to the next recorded line (autoplay chain).
  const playFrom = useCallback((i) => {
    const token = ++run.current;
    const step = (idx) => {
      if (run.current !== token) return;
      setCurrent(idx);
      api.post(`/learning/radio/episodes/${id}/progress`, { lastLineIndex: idx }).catch(() => {});
      const url = recordingUrl(lines[idx]?.audio);
      const next = () => {
        if (run.current !== token) return;
        if (idx < lines.length - 1) step(idx + 1); else complete();
      };
      if (!url) { next(); return; }
      recordings.play(url, 1, next).then((ok) => { if (!ok && run.current === token) run.current++; });
    };
    step(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, lines.length, raw, complete]);

  const stop = () => { run.current++; recordings.stop(); };
  const toggle = () => { if (playing) stop(); else playFrom(current); };
  const goTo = (i) => {
    if (i < 0 || i >= lines.length) return;
    stop(); setCurrent(i);
    if (playing || recordingUrl(lines[i]?.audio)) playFrom(i);
  };

  useEffect(() => () => { run.current++; }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (/input|textarea|select/i.test(e.target?.tagName || '')) return;
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') goTo(current + (isAr ? -1 : 1));
      else if (e.key === 'ArrowLeft') goTo(current + (isAr ? 1 : -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [current]);

  if (status === 'loading') {
    return (
      <div className="h-full flex items-center justify-center bg-zinc-50">
        <div className="w-6 h-6 border-2 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }
  if (status === 'error' || !ep) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 bg-zinc-50 text-center">
        <Headphones size={48} className="text-zinc-300 mb-4" />
        <p className="text-sm text-zinc-500 mb-4">{q('notFound')}</p>
        <button onClick={() => nav('/practice/radio')} className="text-sm font-semibold text-emerald-600 hover:underline">
          {q('backToRadio')}
        </button>
      </div>
    );
  }

  const line = lines[current];
  const lineHasAudio = !!recordingUrl(line?.audio);
  const note = !recordings.allowed ? q('soundOff')
    : recordings.failed ? q('audioFailed')
    : (line && !lineHasAudio ? q('noAudio') : null);

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-10 max-w-[1200px] mx-auto grid gap-6 lg:grid-cols-[340px_1fr] items-start">

          {/* ── Player panel ── */}
          <aside className="lg:sticky lg:top-0 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-5 text-white">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 mb-3">
              <Headphones size={11} />
              <span className="text-[10px] font-bold tracking-wider uppercase">{q('radio')}</span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight" dir="auto">{ep.title}</h2>
            {ep.description && <p className="mt-1 text-sm opacity-90" dir="auto">{ep.description}</p>}

            <div className="mt-5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider opacity-90">
              <span className="tabular-nums" dir="ltr">{current + 1} / {lines.length}</span>
              <span>{playing ? q('playing') : q('paused')}</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-white/25 overflow-hidden" dir="ltr">
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${lines.length ? ((current + 1) / lines.length) * 100 : 0}%` }} />
            </div>

            <div className="mt-5 flex items-center justify-center gap-3" dir="ltr">
              <button onClick={() => goTo(current - 1)} disabled={current === 0} aria-label={q('prev')}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-30">
                <SkipBack size={18} />
              </button>
              <button onClick={toggle} disabled={!recordings.allowed || !lines.some((l) => recordingUrl(l.audio))}
                aria-label={playing ? q('pause') : q('play')}
                className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-md active:scale-95 disabled:opacity-40">
                {playing ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current ms-0.5" />}
              </button>
              <button onClick={() => goTo(current + 1)} disabled={current >= lines.length - 1} aria-label={q('next')}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-30">
                <SkipForward size={18} />
              </button>
              <button onClick={() => goTo(0)} aria-label={q('restart')} title={q('restart')}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25">
                <RotateCcw size={16} />
              </button>
            </div>

            {(hasTr || hasRoman) && (
              <div className="mt-5 grid gap-2 text-sm">
                {hasTr && <Toggle on={showTr} label={q('showTranslation')} onChange={(v) => { setShowTr(v); setPref('radio-show-translation', v); }} />}
                {hasRoman && <Toggle on={showRoman} label={q('showRoman')} onChange={(v) => { setShowRoman(v); setPref('radio-show-roman', v); }} />}
              </div>
            )}
            <p className="hidden lg:block mt-5 text-[11px] opacity-75">{q('tip')}</p>
          </aside>

          {/* ── Transcript ── */}
          <section>
            {note && <p role="status" className="mb-3 rounded-xl bg-orange-50 border border-orange-200 px-4 py-2.5 text-sm text-orange-800">{note}</p>}

            {lines.length === 0 ? (
              <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
                <Headphones size={28} className="mx-auto mb-3 text-emerald-600" />
                <div className="text-base font-bold text-zinc-900">{q('noLines')}</div>
              </div>
            ) : (
              <ol className="space-y-2.5">
                {lines.map((l, i) => {
                  const active = i === current;
                  const past = i < current;
                  return (
                    <li key={l.id || i} ref={active ? activeRef : null}>
                      <button onClick={() => goTo(i)} aria-current={active ? 'true' : undefined}
                        className={`w-full text-start rounded-2xl border p-4 transition-all ${
                          active ? 'border-emerald-300 bg-emerald-50 shadow-sm'
                            : past ? 'border-zinc-100 bg-zinc-50/50 opacity-70 hover:opacity-100'
                            : 'border-zinc-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/40'}`}>
                        <div className="flex items-start gap-3">
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base ${active ? 'bg-emerald-500 text-white' : 'bg-zinc-100 text-zinc-500'}`}>
                            {l.avatar || i + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            {l.speaker && <div className="mb-0.5 text-[11px] font-bold uppercase tracking-wide text-zinc-400" dir="auto">{l.speaker}</div>}
                            <div className={`text-lg font-semibold leading-snug ${active ? 'text-emerald-900' : 'text-zinc-900'}`} dir="auto">{l.text}</div>
                            {showRoman && l.roman && <div className="mt-1 text-sm font-medium text-emerald-700" dir="ltr">{l.roman}</div>}
                            {showTr && l.translation && <div className="mt-1 text-sm text-zinc-500" dir="auto">{l.translation}</div>}
                          </div>
                          {active && playing && <Volume2 size={18} className="shrink-0 text-emerald-600 animate-pulse" />}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}

            {lines.length > 0 && (
              <div className="mt-6 flex justify-center">
                {done ? (
                  <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">
                    <CheckCircle2 size={18} /> {q('completed')}
                    {xp > 0 && <span className="inline-flex items-center gap-1" dir="ltr"><Sparkles size={14} /> +{xp} {q('xp')}</span>}
                  </div>
                ) : (
                  <button onClick={complete} className="px-5 h-11 rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700">
                    {q('markDone')}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Toggle({ on, label, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2">
      <span>{label}</span>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-white" />
    </label>
  );
}
