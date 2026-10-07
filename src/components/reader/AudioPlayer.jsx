import { useCallback, useEffect, useRef, useState } from 'react';
import { Headphones, Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward } from 'lucide-react';
import { useLibText } from '../../pages/library/libHelpers';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };

/**
 * Audiobook chapter: a list of recordings played one after another.
 * Position = { track, time }; progress = share of tracks played, so the book resumes where the listener stopped.
 */
export default function AudioPlayer({ block, saved, onPosition }) {
  const { q } = useLibText();
  const tracks = block.props.tracks;
  const [idx, setIdx] = useState(() => Math.min(Math.max(0, Number.isInteger(saved?.track) ? saved.track : 0), tracks.length - 1));
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(() => { try { return Number(localStorage.getItem('reader_audio_speed')) || 1; } catch { return 1; } });
  const [failed, setFailed] = useState(false);
  const el = useRef(null);
  const startAt = useRef(Number.isInteger(saved?.track) && saved.track === idx ? Number(saved.time) || 0 : 0);

  const report = useCallback((t, d) => {
    const frac = d > 0 ? Math.min(1, t / d) : 0;
    onPosition({ track: idx, time: Math.floor(t) }, Math.round(((idx + frac) / tracks.length) * 100));
  }, [idx, onPosition, tracks.length]);

  useEffect(() => { if (el.current) el.current.playbackRate = speed; }, [speed, idx]);

  const onLoaded = () => {
    const a = el.current; setDur(a.duration || 0); setFailed(false);
    if (startAt.current > 0 && startAt.current < (a.duration || Infinity) - 2) a.currentTime = startAt.current;
    startAt.current = 0; a.playbackRate = speed;
    if (playing) a.play().catch(() => setPlaying(false));
  };
  const onTime = () => { const a = el.current; setTime(a.currentTime); if (Math.floor(a.currentTime) % 3 === 0) report(a.currentTime, a.duration); };
  const toggle = () => { const a = el.current; if (!a) return; if (a.paused) a.play().then(() => setPlaying(true)).catch(() => setFailed(true)); else { a.pause(); setPlaying(false); report(a.currentTime, a.duration); } };
  const jump = (d) => { const a = el.current; if (a) a.currentTime = Math.max(0, Math.min((a.duration || 1e9), a.currentTime + d)); };
  const pick = (i) => { startAt.current = 0; setTime(0); setDur(0); setIdx(Math.min(Math.max(i, 0), tracks.length - 1)); };
  const ended = () => { if (idx < tracks.length - 1) { onPosition({ track: idx + 1, time: 0 }, Math.round(((idx + 1) / tracks.length) * 100)); pick(idx + 1); } else { setPlaying(false); onPosition({ track: idx, time: 0 }, 100); } };

  return (
    <section className="audio-player" aria-label={q('audiobook') || 'Audiobook'}>
      <audio ref={el} src={tracks[idx].url} preload="metadata" onLoadedMetadata={onLoaded} onTimeUpdate={onTime} onEnded={ended} onError={() => setFailed(true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="audio-head"><Headphones size={22} /><div><strong dir="auto">{tracks[idx].title}</strong><span>{idx + 1} / {tracks.length}</span></div></div>
      <input type="range" className="audio-seek" min={0} max={Math.max(1, Math.floor(dur))} value={Math.min(Math.floor(time), Math.floor(dur) || 0)} onChange={(e) => { if (el.current) el.current.currentTime = Number(e.target.value); }} aria-label="Seek" dir="ltr" />
      <div className="audio-times" dir="ltr"><span>{clock(time)}</span><span>{clock(dur)}</span></div>
      <div className="audio-controls" dir="ltr">
        <button type="button" onClick={() => pick(idx - 1)} disabled={idx === 0} aria-label={q('audioPrev')}><SkipBack size={20} /></button>
        <button type="button" onClick={() => jump(-15)} aria-label={q('audioBack')}><RotateCcw size={22} /></button>
        <button type="button" className="audio-main" onClick={toggle} aria-label={playing ? q('audioPause') : q('audioPlay')}>{playing ? <Pause size={26} /> : <Play size={26} />}</button>
        <button type="button" onClick={() => jump(30)} aria-label={q('audioFwd')}><RotateCw size={22} /></button>
        <button type="button" onClick={() => pick(idx + 1)} disabled={idx >= tracks.length - 1} aria-label={q('audioNext')}><SkipForward size={20} /></button>
      </div>
      <div className="audio-speed"><span>{q('audioSpeed')}</span>{SPEEDS.map((s) => <button key={s} type="button" aria-pressed={speed === s} onClick={() => { setSpeed(s); try { localStorage.setItem('reader_audio_speed', String(s)); } catch { /* private mode */ } }}>{s}×</button>)}</div>
      {failed && <p className="audio-fail" role="alert">{q('audioFail')}</p>}
      <details className="audio-list" open={tracks.length <= 12}><summary>{q('audioTracks')}</summary>
        <ol>{tracks.map((t, i) => <li key={i}><button type="button" aria-current={i === idx} onClick={() => pick(i)} dir="auto"><span>{i + 1}</span>{t.title}<em dir="ltr">{t.seconds ? clock(t.seconds) : ''}</em></button></li>)}</ol>
      </details>
      <p className="audio-credit">{q('audioBy')}{block.props.url ? <> <a href={block.props.url} target="_blank" rel="noopener noreferrer">LibriVox</a></> : null}</p>
    </section>
  );
}
