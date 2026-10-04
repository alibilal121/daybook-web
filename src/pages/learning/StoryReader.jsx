import { uiText } from "../../lib/uiText.js";
import { useRecordedAudio } from '../../components/lesson/useRecordedAudio';
import { recordingUrl } from '../../lib/optionAudio';
import { tOr } from '../../lib/tOr';
import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useRewards } from '../../hooks/useRewards';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Volume2, Sparkles, Star, Check,
} from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
export default function StoryReader() {
  const rewards = useRewards();
  const { t, lang } = useLocale();
  const { storyId } = useParams();
  const nav = useNavigate();
  const recordings = useRecordedAudio(storyId);
  const [story, setStory] = useState(null);
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [completed, setCompleted] = useState(false);

  useSetPageTitle({ title: story?.title || t('auto.stories') });

  useEffect(() => {
    Promise.all([
      api.get(`/learning/stories/${storyId}`).catch(() => ({ data: null })),
      api.get(`/learning/stories/${storyId}/lines`).catch(() => ({ data: [] })),
    ]).then(([sRes, lRes]) => {
      setStory(sRes.data);
      setLines(lRes.data || sRes.data?.lines || []);
    }).finally(() => setLoading(false));
  }, [storyId]);

  const markComplete = async () => {
    try {
      await api.post(`/learning/stories/${storyId}/complete`).catch(() => {});
      setCompleted(true);
    } catch {}
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-line border-t-amber-500 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <BookOpen size={48} className="text-zinc-200 mx-auto mb-4" />
          <p className="text-sm text-slate mb-4">{t('learn.storyNotFound')}</p>
          <button
            onClick={() => nav('/learn/stories')}
            className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium"
          >{t('auto.back_to_stories')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-paper">
      {/* Header */}

      <main className="flex-1 overflow-y-auto">
        <div className="px-4 lg:px-8 py-6 pb-24 max-w-2xl mx-auto space-y-4">

          {/* Story description */}
          {story.description && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
              {story.description}
            </div>
          )}

          {recordings.failed && <p role="status" className="text-sm text-slate">{tOr(t, 'lesson.optionAudioFailed', lang === 'ar' ? 'تعذّر تشغيل التسجيل. يمكنك متابعة القراءة.' : uiText("Recording could not play. You can continue reading."))}</p>}
          {/* Lines */}
          {lines.length === 0 ? (
            <div className="bg-surface rounded-xl border border-line px-6 py-16 text-center">
              <BookOpen size={48} className="text-zinc-200 mx-auto mb-4" />
              <p className="text-sm text-slate">{t('learn.noContentInStory')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {lines.map((line, i) => (
                <StoryLine
                  key={line.id || i}
                  line={line}
                  index={i}
                  showTranslation={showTranslation}
                  onSpeak={() => recordings.play(line.audio_url)}
                  canSpeak={recordings.allowed && !!recordingUrl(line.audio_url)}
                />
              ))}
            </div>
          )}

          {/* Complete button */}
          {lines.length > 0 && !completed && (
            <button
              onClick={markComplete}
              className="w-full h-14 rounded-2xl bg-emerald-600 text-white text-base font-semibold tracking-tight hover:bg-emerald-700 active:scale-[0.99] transition flex items-center justify-center gap-2"
            >
              <Check size={18} strokeWidth={2.5} />{t('auto.mark_as_read')}</button>
          )}

          {completed && (
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">🎉</div>
              <div className="text-lg font-semibold tracking-tight text-emerald-900">{t('auto.story_complete')}</div>
              <div className="text-sm text-emerald-700 mt-1 flex items-center justify-center gap-2">
                <Sparkles size={14} />
                +{rewards.get('lesson_complete', story.xp_reward || 30)}{uiText(" XP")}</div>
              <button
                onClick={() => nav('/learn/stories')}
                className="mt-4 inline-block px-5 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
              >{t('auto.back_to_stories')}</button>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function StoryLine({ line, index, showTranslation, onSpeak, canSpeak }) {
  const { t } = useLocale();
  const text = line.line_text || line.text || '';
  const translation = line.line_translation || line.translation;

  return (
    <div className="bg-surface rounded-xl border border-line p-5 hover:border-line transition">
      <div className="flex items-start gap-3">
        {/* Number */}
        <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-semibold shrink-0">
          {index + 1}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {line.speaker && (
            <div className="text-[11px] font-semibold tracking-wide uppercase text-amber-600 mb-1">
              {line.speaker}
            </div>
          )}
          <div className="text-lg font-semibold tracking-tight text-ink leading-snug">
            {text}
          </div>
          {showTranslation && translation && (
            <div className="text-sm text-slate mt-1.5 italic">
              {translation}
            </div>
          )}
        </div>

        {/* Speak */}
        <button
          type="button"
          disabled={!canSpeak}
          aria-label={t('auto.listen')}
          onClick={onSpeak}
          className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center hover:bg-amber-100 transition shrink-0 disabled:opacity-40 disabled:cursor-default"
          title={t('auto.listen')}
        >
          <Volume2 size={15} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
