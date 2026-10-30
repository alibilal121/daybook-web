import { useRecordedAudio } from '../../components/lesson/useRecordedAudio';
import { recordingUrl } from '../../lib/optionAudio';
import { tOr } from '../../lib/tOr';
import { useEffect, useRef, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Volume2, Square, Check } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { StoryCover } from '../../components/learning/StoryCover';
import '../../components/learning/stories.css';
export default function StoryReader() {
  const { t, lang } = useLocale();
  const { storyId } = useParams();
  const ar = lang === 'ar';
  const recordings = useRecordedAudio(storyId, { preserveVoice: true });
  const [activeLine, setActiveLine] = useState(null);
  const [playingStory, setPlayingStory] = useState(false);
  const storySequence = useRef(0);
  const [story, setStory] = useState(null);
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadCode, setLoadCode] = useState('');
  const [lockedCourse, setLockedCourse] = useState(null);
  const label = (key, fallback, vars) => tOr(t, `stories.${key}`, fallback, vars);
  useSetPageTitle({ title: ar ? story?.title_ar || story?.title || label('title', 'Stories') : story?.title || label('title', 'Stories') });
  useEffect(() => {
    let active = true;
    storySequence.current++; recordings.stop(); setPlayingStory(false);
    setActiveLine(null); setLoading(true); setStory(null); setLines([]); setAnswers({}); setCompleted(false); setError(''); setLoadCode('');
    Promise.all([
      api.get(`/learning/stories/${storyId}`, { params: { lang } }),
      api.get(`/learning/stories/${storyId}/lines`, { params: { lang } }),
    ]).then(([s, l]) => {
      if (!active) return;
      setStory(s.data); setLines(l.data || []); setCompleted(!!s.data.completed);
    }).catch(e => { if (active) { setLoadCode(e.response?.data?.code || 'LOAD_ERROR'); setLockedCourse(e.response?.data?.course_id || null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; storySequence.current++; };
  }, [storyId, lang]);
  function stopStory() { storySequence.current++; setPlayingStory(false); recordings.stop(); setActiveLine(null); }
  function playStory() {
    const request = ++storySequence.current;
    setPlayingStory(true);
    async function next(index) {
      if (request !== storySequence.current) return;
      const line = lines[index];
      if (!line) { setPlayingStory(false); setActiveLine(null); return; }
      if (!recordingUrl(line.audio_url)) { setPlayingStory(false); return; }
      setActiveLine(line.id);
      const ok = await recordings.play(line.audio_url, 1, () => next(index + 1));
      if (!ok && request === storySequence.current) { setPlayingStory(false); setActiveLine(null); }
    }
    next(0);
  }
  const questions = story?.questions || [];
  const ready = questions.every((_, i) => Number.isInteger(answers[i]));
  async function markComplete() {
    if (saving || !ready) return;
    setSaving(true); setError('');
    try {
      const r = await api.post(`/learning/stories/${storyId}/complete`, { answers: questions.map((_, i) => answers[i]) });
      if (!r.data?.completed) throw new Error('Progress was not saved');
      setCompleted(true);
    } catch (e) {
      setError(e.response?.data?.code === 'STORY_CHECK_AGAIN' ? label('checkAgain', 'One or more answers need another look. Read the story again and try once more.') : label('saveError', 'Your progress could not be saved. Please try again.'));
    } finally { setSaving(false); }
  }
  if (loading) return <div className="story-reader" aria-busy="true"><div className="h-64 bg-raised rounded-2xl animate-pulse" /><div className="h-40 mt-4 bg-raised rounded-2xl animate-pulse" /></div>;
  if (!story) return <main className="story-reader"><div className="story-empty"><BookOpen size={32} className="mx-auto mb-4" /><p role="status">{loadCode === 'STORY_UNIT_LOCKED' ? label('unlock', 'Finish earlier units') : loadCode === 'COURSE_NOT_PURCHASED' ? label('courseAccess', 'Open the course to check your access.') : label('loadError', 'Stories could not load. Please try again.')}</p><Link to={lockedCourse ? `/learn/${lockedCourse}` : '/learn/stories'} className="block mt-4 text-emerald-700">{label('back', 'Back to stories')}</Link></div></main>;
  const translated = lines.some(l => l.line_translation && l.line_translation !== l.line_text);
  const title = ar ? story.title_ar || story.title : story.title;
  const description = ar ? story.description_ar || story.description : story.description;
  return <div className="h-full overflow-y-auto bg-paper"><main className="story-reader">
    <div className="story-reader-top"><Link to="/learn/stories" className="inline-flex items-center gap-2"><ArrowLeft size={17} className="rtl:rotate-180" />{label('back', 'Back to stories')}</Link>{story.unit_id && <Link to={`/learn/${story.course_id}`}>{label('unit', 'Unit {n}', { n: story.unit_order })}</Link>}</div>
    <header className="story-reader-header"><StoryCover story={story} /><div className="story-reader-title"><h1 dir="auto">{title}</h1>{ar && story.title_ar && <p dir="ltr">{story.title}</p>}<p dir="auto">{description}</p></div></header>
    <div className="story-reader-tools flex-wrap"><button type="button" onClick={() => playingStory ? stopStory() : playStory()} disabled={!lines.length} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 font-semibold text-emerald-700">{playingStory ? <Square size={16}/> : <Volume2 size={16}/>} {ar ? (playingStory ? 'إيقاف القصة' : 'استمع إلى القصة كاملة') : (playingStory ? 'Stop story' : 'Listen to the full story')}</button><span>{label('lines', '{n} lines', { n: lines.length })}</span>{translated && <label><input type="checkbox" checked={showTranslation} onChange={e => setShowTranslation(e.target.checked)} />{label('translation', 'Show translation')}</label>}</div>
    {recordings.failed && <p role="status" className="story-notice mb-4">{label('audioError', 'The recording could not play. You can continue reading.')}</p>}
    <div className="story-dialogue">{lines.map((line, i) => <div key={line.id} className={`story-dialogue-line ${recordings.playing && activeLine === line.id ? 'story-line-playing' : ''}`}>
      <span className="story-dialogue-number">{i + 1}</span><div className="flex-1 min-w-0">
        {line.speaker && <p dir="auto" className="mb-1 text-xs font-bold text-emerald-700">{line.speaker}</p>}
        <p className="story-dialogue-text" dir="auto" lang={story.language === 'English' ? 'en' : undefined}>{line.line_text || line.text}</p>
        {showTranslation && line.line_translation && line.line_translation !== line.line_text && <p className="story-dialogue-translation" dir="auto">{line.line_translation}</p>}
      </div>{recordings.allowed && recordingUrl(line.audio_url) && <button type="button" onClick={() => { storySequence.current++; setPlayingStory(false); if (recordings.playing && activeLine === line.id) { recordings.stop(); setActiveLine(null); } else { setActiveLine(line.id); recordings.play(line.audio_url, 1); } }} aria-pressed={recordings.playing && activeLine === line.id} aria-label={`${tOr(t, 'auto.listen', 'Listen')} · ${i + 1}`} className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50">{recordings.playing && activeLine === line.id ? <Square size={18} /> : <Volume2 size={18} />}</button>}
    </div>)}</div>
    {!lines.length && <p className="story-empty">{label('noContent', 'This story has no content yet.')}</p>}
    {lines.length > 0 && !completed && <section className="story-quiz" aria-labelledby="story-check-heading">
      <h2 id="story-check-heading">{questions.length ? label('check', 'A quick reading check') : label('finishReading', 'Finished reading?')}</h2>
      {questions.map((q, i) => <fieldset key={i}><legend dir="auto">{ar ? q.ar || q.en : q.en}</legend>{(ar ? q.options_ar || q.options : q.options_en || q.options)?.map((option, j) => <label key={j} className="story-answer"><input type="radio" name={`question-${i}`} checked={answers[i] === j} onChange={() => { setAnswers(prev => ({ ...prev, [i]: j })); setError(''); }} /><span dir="auto">{option}</span></label>)}</fieldset>)}
      {error && <p role="alert" className="story-notice mt-4">{error}</p>}
      <button type="button" disabled={!ready || saving} onClick={markComplete} className="story-complete-button"><Check size={18} />{saving ? label('saving', 'Saving…') : label('complete', 'Complete the story')}</button>
    </section>}
    {completed && <div className="story-completed" role="status"><Check size={25} className="mx-auto mb-2" /><p className="font-bold">{label('completed', 'Story completed')}</p><p className="text-sm mt-1">{label('saved', 'Your reading progress is saved.')}</p><Link to={`/learn/${story.course_id}`} className="inline-block mt-4 underline underline-offset-4">{label('backUnit', 'Back to the unit')}</Link></div>}
  </main></div>;
}
