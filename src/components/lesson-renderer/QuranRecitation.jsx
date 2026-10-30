import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import { activeWordAt, parseTimings, recitationWords, safeAudioUrl, matchingWords } from './quranTiming';

export default function QuranRecitation({ block }) {
  const { lang } = useLocale();
  const label = (en, ar) => lang === 'ar' ? ar : en;
  const p = block.props || {}, text = block.content?.[0]?.text || '';
  const words = useMemo(() => recitationWords(text), [text]);
  const rows = useMemo(() => p.quranAlignedWords && !matchingWords(words, p.quranAlignedWords) ? [] : parseTimings(p.quranTimings, words.length), [p.quranTimings, words, p.quranAlignedWords]);
  const [active, setActive] = useState(0), [failed, setFailed] = useState(false), [playing, setPlaying] = useState(false);
  const audio = useRef(null), src = safeAudioUrl(p.quranAudioUrl);
  useEffect(() => { setActive(0); setFailed(false); setPlaying(false); }, [src, text, p.quranTimings]);
  const track = () => setActive(activeWordAt(rows, (audio.current?.currentTime || 0) * 1000));
  useEffect(() => {
    let frame;
    const tick = () => { if (audio.current && !audio.current.paused) track(); frame = requestAnimationFrame(tick); };
    if (src && playing) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [src, rows, playing]);
  return <section className="quran-recitation" dir="rtl" aria-label={label('Quran recitation', 'تلاوة القرآن')}>
    <p className="quran-recitation-text">﴿{words.map((word, i) => <span key={i} className={rows.some(r => r[0] === i+1 && r[1] <= (audio.current?.currentTime || 0)*1000 && (audio.current?.currentTime || 0)*1000 < r[2]) && active ? 'quran-word is-active' : 'quran-word'}>{word}{i < words.length-1 ? ' ' : ''}</span>)}﴾</p>
    {src && <div className="quran-audio-card">
      <audio key={src} ref={audio} src={src} controls preload="none" aria-label={label('Play Quran recitation', 'تشغيل تلاوة القرآن')} onTimeUpdate={track} onSeeked={track} onPause={() => setPlaying(false)} onPlay={e => { setPlaying(true); e.currentTarget.closest('.lesson-custom-scope')?.querySelectorAll('.quran-recitation audio').forEach(other => { if (other !== e.currentTarget) other.pause(); }); }} onEnded={e => { setPlaying(false); setActive(0); if (p.quranAutoAdvance) { const tracks = Array.from(e.currentTarget.closest('.lesson-custom-scope')?.querySelectorAll('.quran-recitation audio') || []); tracks[tracks.indexOf(e.currentTarget)+1]?.play().catch(() => {}); } }} onError={() => setFailed(true)} />
      {failed && <p role="alert">{label('The recording could not load. Please try again.', 'تعذر تحميل التسجيل، يرجى المحاولة مجددًا.')}</p>}
    </div>}
  </section>;
}
