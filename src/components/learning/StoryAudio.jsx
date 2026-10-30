import { forwardRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { tOr } from '../../lib/tOr';
import { recordingUrl } from '../../lib/optionAudio';
export const StoryAudio = forwardRef(function StoryAudio({ url, onPlay }, ref) {
  const { t } = useLocale();
  const [failed, setFailed] = useState(false);
  const [speed, setSpeed] = useState(1);
  if (!recordingUrl(url)) return null;
  return <section className="story-audio" aria-labelledby="story-audio-heading">
    <div className="story-audio-heading">
      <h2 id="story-audio-heading"><Volume2 size={18} />{tOr(t, 'stories.listenStory', 'Listen to the story')}</h2>
      <label>{tOr(t, 'stories.audioSpeed', 'Speed')} <select value={speed} onChange={e => {
        const rate = Number(e.target.value); setSpeed(rate);
        if (ref?.current) ref.current.playbackRate = rate;
      }}><option value={0.85}>{tOr(t, 'stories.audioSlow', 'Slower')}</option><option value={1}>{tOr(t, 'stories.audioNormal', 'Normal')}</option></select></label>
    </div>
    <audio ref={ref} controls preload="metadata" src={url} onPlay={onPlay}
      onError={() => setFailed(true)} onCanPlay={() => setFailed(false)}
      onLoadedMetadata={e => { e.currentTarget.playbackRate = speed; }}
      aria-label={tOr(t, 'stories.listenStory', 'Listen to the story')} />
    {failed && <p role="alert">{tOr(t, 'stories.audioLoadError', 'Audio could not load. Please try again.')} <button type="button" onClick={() => {
      setFailed(false); ref?.current?.load();
    }}>{tOr(t, 'stories.audioRetry', 'Retry')}</button></p>}
  </section>;
});
