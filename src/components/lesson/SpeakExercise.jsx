import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { cn } from '../../lib/utils';

// Chrome/Edge/Safari expose this; Firefox doesn't.
const Recognition =
  typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

const DIGITS = { 0: '零', 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', 10: '十' };

// Strip spaces/punctuation (ASCII + CJK) and spell out numbers the
// recogniser may return as digits, so "10" matches 十.
export function normalizeSpeech(text = '') {
  return String(text)
    .replace(/\d+/g, (d) => DIGITS[Number(d)] ?? d)
    .replace(/[\s.,!?;:'"。，！？；：、“”‘’()（）]/g, '')
    .toLowerCase();
}

export function speechMatches(heard, target) {
  const h = normalizeSpeech(heard);
  const t = normalizeSpeech(target);
  return Boolean(t) && (h === t || h.includes(t));
}

/**
 * Graded pronunciation drill: the learner says `target`, the browser's
 * speech recogniser transcribes it, and a match counts as correct.
 * Two misses → onComplete(false). If speech recognition or the mic is
 * unavailable, `onSkip()` moves on with no penalty.
 */
export function SpeakExercise({ target, lang = 'zh-CN', pinyin, onComplete, onSkip, disabled, t = (k, f) => f }) {
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [misses, setMisses] = useState(0);
  const [error, setError] = useState(Recognition ? null : 'unsupported');
  const recRef = useRef(null);

  useEffect(() => () => recRef.current?.abort?.(), []);
  useEffect(() => { setHeard(''); setMisses(0); }, [target]);

  const start = () => {
    if (!Recognition || disabled) return;
    const rec = new Recognition();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 5;
    rec.onresult = (e) => {
      const alts = Array.from(e.results[0] || []).map((a) => a.transcript);
      setHeard(alts[0] || '');
      if (alts.some((a) => speechMatches(a, target))) {
        onComplete(true);
      } else {
        const next = misses + 1;
        setMisses(next);
        if (next >= 2) onComplete(false);
      }
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('mic');
      else if (e.error !== 'no-speech' && e.error !== 'aborted') setError('failed');
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setHeard('');
    setListening(true);
    rec.start();
  };

  const stop = () => recRef.current?.stop?.();

  if (error) {
    const msg = {
      unsupported: t('lesson.speakUnsupported', "Speaking exercises aren't supported in this browser."),
      mic: t('lesson.speakNoMic', 'Microphone access is blocked.'),
      failed: t('lesson.speakFailed', "Couldn't hear you just now."),
    }[error];
    return (
      <div className="mx-auto max-w-[520px] rounded-2xl border-2 border-line bg-paper p-5 text-center">
        <p className="font-bold text-slate mb-4">{msg}</p>
        <button
          type="button"
          onClick={onSkip}
          className="h-12 px-6 rounded-2xl border-2 border-line bg-white font-extrabold uppercase tracking-wide text-slate hover:bg-zinc-50"
        >
          {t('lesson.speakSkip', "Can't speak now — skip")}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[520px] flex-col items-center gap-4 text-center">
      <div className="text-4xl font-extrabold text-ink">{target}</div>
      {pinyin && <div className="text-base font-bold text-slate">{pinyin}</div>}

      <button
        type="button"
        disabled={disabled}
        onClick={listening ? stop : start}
        aria-label={listening ? t('lesson.speakStop', 'Stop') : t('lesson.speakStart', 'Tap and speak')}
        className={cn(
          'flex h-24 w-24 items-center justify-center rounded-full border-4 transition shadow-[0_4px_0_0_rgba(0,0,0,0.1)]',
          listening ? 'border-rose-400 bg-rose-50 text-rose-600 animate-pulse' : 'border-sky-400 bg-sky-50 text-sky-600 hover:bg-sky-100',
        )}
      >
        {listening ? <Square size={36} /> : <Mic size={40} />}
      </button>
      <p className="text-xs font-extrabold uppercase tracking-widest text-slate">
        {listening ? t('lesson.speakListening', 'Listening…') : t('lesson.speakStart', 'Tap and speak')}
      </p>

      {heard && misses > 0 && (
        <p className="font-bold text-rose-700">
          {t('lesson.speakHeard', 'We heard:')} <span className="font-extrabold">{heard}</span>
          {misses < 2 && <> — {t('lesson.speakTryAgain', 'try again')}</>}
        </p>
      )}

      <button type="button" onClick={onSkip} className="text-sm font-bold text-slate underline hover:text-ink">
        {t('lesson.speakSkip', "Can't speak now — skip")}
      </button>
    </div>
  );
}
