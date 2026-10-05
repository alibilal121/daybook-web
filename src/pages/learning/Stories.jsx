import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { StoryCard } from '../../components/learning/StoryCard';
import { selectedStoryCourse } from '../../lib/storyCourse';
import { tOr } from '../../lib/tOr';
export default function Stories() {
  const { t, lang, learningLang, learningCourseId } = useLocale();
  const [params, setParams] = useSearchParams();
  const [course, setCourse] = useState(null);
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const unit = params.get('unit');
  useSetPageTitle({ title: tOr(t, 'stories.title', 'Stories') });
  useEffect(() => {
    let active = true;
    setLoading(true); setError(false); setStories([]); setCourse(null);
    (async () => {
      try {
        const { data } = await api.get('/learning/courses', { params: { lang: 'en' } });
        const picked = selectedStoryCourse(data || [], learningCourseId, learningLang);
        if (!active) return;
        setCourse(picked);
        if (!picked) return;
        const result = await api.get('/learning/stories', { params: { courseId: picked.id, lang } });
        if (active) setStories(result.data || []);
      } catch { if (active) setError(true); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [learningCourseId, learningLang, lang]);
  const units = [...new Map(stories.filter(s => s.unit_id).map(s => [s.unit_id, s])).values()];
  const visible = unit ? stories.filter(s => s.unit_id === unit) : stories;
  return <div className="h-full overflow-y-auto bg-paper"><main className="story-library">
    <header className="story-library-intro">
      <h1>{tOr(t, 'stories.title', 'Stories')}</h1>
      <p>{tOr(t, 'stories.intro', 'Small stories from the topics you are learning. Read at your level, uncover the surprise, and check what you understood.')}</p>
    </header>
    {!loading && course && <div className="story-library-controls">
      <Link to={`/learn/${course.id}`} className="inline-flex items-center gap-2 text-sm text-emerald-700"><BookOpen size={17} />{lang === 'ar' ? course.name_ar || course.name : course.name}</Link>
      {units.length > 0 && <select aria-label={tOr(t, 'stories.filterUnit', 'Filter by unit')} value={unit || ''} onChange={e => {
        const next = new URLSearchParams(params); e.target.value ? next.set('unit', e.target.value) : next.delete('unit'); setParams(next);
      }}><option value="">{tOr(t, 'stories.allUnits', 'All units')}</option>{units.map(s => <option value={s.unit_id} key={s.unit_id}>{tOr(t, 'stories.unit', 'Unit {n}', { n: s.unit_order })} · {lang === 'ar' ? s.unit_title_ar || s.unit_title : s.unit_title}</option>)}</select>}
    </div>}
    {loading ? <div className="story-library-grid" aria-busy="true">{[1,2,3].map(i => <div key={i} className="h-72 rounded-2xl bg-raised animate-pulse" />)}</div> :
      error ? <p role="alert" className="story-empty">{tOr(t, 'stories.loadError', 'Stories could not load. Please try again.')}</p> :
      !course ? <div className="story-empty"><p>{tOr(t, 'stories.pickCourse', 'Choose your learning language to see its stories.')}</p><Link to="/learn?browse=1" className="block mt-4 text-emerald-700">{tOr(t, 'stories.chooseCourse', 'Choose a course')}</Link></div> :
      visible.length === 0 ? <p className="story-empty">{tOr(t, 'stories.emptyLanguage', 'Stories for this course are coming soon.')}</p> :
      <div className="story-library-grid">{visible.map(s => <StoryCard key={s.id} story={s} />)}</div>}
  </main></div>;
}
