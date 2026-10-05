import { useState } from 'react';
import { TopicIllustration } from '../lesson/TopicIllustration';
import { unitScene } from '../../lib/courseVisuals';
export function StoryCover({ story, className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = story.cover_image_url || story.image_url;
  const atlas = src?.includes('english-units-20261005.webp');
  const index = Math.max(0, Math.min(9, Number(story.image_index) || 0));
  return <div className={`story-cover ${className}`} aria-hidden="true">
    {src && !failed ? <div className="story-cover-window">
      <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)}
        className={atlas ? 'story-cover-atlas' : 'story-cover-photo'}
        style={atlas ? { insetInlineStart: 'auto', left: `${-(index % 2) * 100}%`, top: `${-Math.floor(index / 2) * 100}%` } : undefined} />
    </div> : <TopicIllustration scene={story.scene || unitScene(story.unit_id) || 'greetings'} className="story-cover-fallback" />}
  </div>;
}
