import { uiText } from "../../lib/uiText.js";
import { useState } from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { recordingUrl } from '../../lib/optionAudio';
import { useRecordedAudio } from './useRecordedAudio';
import { cn } from '../../lib/utils';
import { useLocale } from '../../contexts/LocaleContext';
import { tOr } from '../../lib/tOr';
import { CourseVoicePicker } from './CourseVoicePicker';

/**
 * Two buttons for any exercise that has an audio_url:
 *  - 🔊 Normal  → 1× speed
 *  - 🐢 Slow   → 0.5× speed
 */
export function SlowAudioButton({ audioUrl, className, onUnavailable }) {
  const { t, lang } = useLocale();
  const recordings = useRecordedAudio(audioUrl);
  const [playing, setPlaying] = useState(null);

  const play = async (rate) => {
    if (!audioUrl || !recordings.allowed) return;
    setPlaying(rate);
    const ok = await recordings.play(audioUrl, rate);
    if (!ok) onUnavailable?.();
  };

  if (!recordingUrl(audioUrl)) return null;

  return (
    <div className={cn('flex flex-wrap items-center gap-2 justify-center mb-4', className)}>
      <button
        type="button"
        disabled={!recordings.allowed}
        onClick={() => play(1)}
        className={cn(
          'flex items-center gap-2 h-11 px-4 rounded-xl border-2 font-bold text-sm transition',
          recordings.playing && playing === 1
            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
            : 'border-line bg-surface text-ink hover:bg-paper active:translate-y-[1px]'
        )}
        aria-label={t('lesson.playAudio')}
      >
        <Volume2 size={16} strokeWidth={2.2} />
        {tOr(t, 'lesson.play', 'Play')}
      </button>
      <button
        type="button"
        disabled={!recordings.allowed}
        onClick={() => play(0.5)}
        className={cn(
          'flex items-center gap-2 h-11 px-4 rounded-xl border-2 font-bold text-sm transition',
          recordings.playing && playing === 0.5
            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
            : 'border-line bg-surface text-ink hover:bg-paper active:translate-y-[1px]'
        )}
        aria-label={t('lesson.playAudioSlow')}
        title={t('lesson.slowAudio')}
      >
        <Turtle size={16} strokeWidth={2.2} />
        {tOr(t, 'lesson.slow', 'Slow')}
      </button>
      <CourseVoicePicker audioUrl={audioUrl} onChange={recordings.stop} />
      {recordings.failed && <span role="status" className="text-sm text-slate">{tOr(t, 'lesson.optionAudioFailed', lang === 'ar' ? 'تعذّر تشغيل التسجيل.' : uiText("Recording could not play."))}</span>}
    </div>
  );
}
