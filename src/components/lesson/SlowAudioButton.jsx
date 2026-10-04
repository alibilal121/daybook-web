import { useState } from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { playAudio } from '../../lib/audio';
import { cn } from '../../lib/utils';
import { useLocale } from '../../contexts/LocaleContext';
import { tOr } from '../../lib/tOr';

/**
 * Two buttons for any exercise that has an audio_url:
 *  - 🔊 Normal  → 1× speed
 *  - 🐢 Slow   → 0.5× speed
 */
export function SlowAudioButton({ audioUrl, className }) {
  const { t } = useLocale();
  const [playing, setPlaying] = useState(null);

  const play = (rate) => {
    if (!audioUrl) return;
    playAudio(audioUrl, rate);
    setPlaying(rate);
    setTimeout(() => setPlaying(null), 1200);
  };

  if (!audioUrl) return null;

  return (
    <div className={cn('flex items-center gap-2 justify-center mb-4', className)}>
      <button
        type="button"
        onClick={() => play(1)}
        className={cn(
          'flex items-center gap-2 h-11 px-4 rounded-xl border-2 font-bold text-sm transition',
          playing === 1
            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
            : 'border-line bg-white text-ink hover:bg-zinc-50 active:translate-y-[1px]'
        )}
        aria-label={t('lesson.playAudio')}
      >
        <Volume2 size={16} strokeWidth={2.2} />
        {tOr(t, 'lesson.play', 'Play')}
      </button>
      <button
        type="button"
        onClick={() => play(0.5)}
        className={cn(
          'flex items-center gap-2 h-11 px-4 rounded-xl border-2 font-bold text-sm transition',
          playing === 0.5
            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
            : 'border-line bg-white text-ink hover:bg-zinc-50 active:translate-y-[1px]'
        )}
        aria-label={t('lesson.playAudioSlow')}
        title={t('lesson.slowAudio')}
      >
        <Turtle size={16} strokeWidth={2.2} />
        {tOr(t, 'lesson.slow', 'Slow')}
      </button>
    </div>
  );
}
