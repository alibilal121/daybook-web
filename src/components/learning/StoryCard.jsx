import { Link } from 'react-router-dom';
import { BookOpen, Lock, Check, ArrowUpRight } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { StoryCover } from './StoryCover';
import { tOr } from '../../lib/tOr';
import './stories.css';
export function StoryCard({ story, compact = false }) {
  const { t, lang } = useLocale();
  const ar = lang === 'ar';
  const locked = story.available === false;
  const title = ar ? story.title_ar || story.title : story.title;
  const description = ar ? story.description_ar || story.description : story.description;
  const body = <>
    <StoryCover story={story} />
    <div className="story-card-body">
      <div className="story-card-meta"><span>{tOr(t, 'stories.unit', 'Unit {n}', { n: story.unit_order || 1 })}</span><span dir="auto">{story.level_label?.split(" · ")[0] || story.course_level || ""}</span></div>
      <h3 dir="auto">{title}</h3>
      {ar && story.title_ar && <p className="story-card-target" dir="ltr">{story.title}</p>}
      {!compact && <p className="story-card-description" dir="auto">{description}</p>}
      <div className="story-card-action">
        <span>{locked ? <Lock size={15} /> : story.completed ? <Check size={15} /> : <BookOpen size={15} />}
          {locked ? tOr(t, 'stories.unlock', 'Finish earlier units') : story.completed ? tOr(t, 'stories.readAgain', 'Read again') : tOr(t, 'stories.read', 'Read the story')}</span>
        {!locked && <ArrowUpRight size={17} className="rtl:-scale-x-100" />}
      </div>
    </div>
  </>;
  return locked ? <article className={`story-card is-locked ${compact ? 'is-compact' : ''}`}>{body}</article> :
    <Link to={`/learn/stories/${encodeURIComponent(story.id)}`} className={`story-card ${compact ? 'is-compact' : ''}`}>{body}</Link>;
}
