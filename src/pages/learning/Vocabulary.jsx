import { uiText } from "../../lib/uiText.js";
import { useRecordedAudio } from '../../components/lesson/useRecordedAudio';
import { recordingUrl } from '../../lib/optionAudio';
import { tOr } from '../../lib/tOr';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BookMarked, Search, Volume2, Star, Sparkles,
} from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
import HearItButton from '../../components/clips/HearItButton';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
export default function Vocabulary() {
  const { t, lang } = useLocale();
  const nav = useNavigate();
  const recordings = useRecordedAudio(lang);
  const [words, setWords] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Show page title + back link in shared AppBar
  useSetPageTitle({
    title: t('auto.vocabulary'),
    icon: '📖',
  });

  useEffect(() => {
    api.get('/learning/vocabulary')
      .then(r => setWords(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [lang]);

  const filtered = search.trim()
    ? words.filter(w =>
        (w.word || '').toLowerCase().includes(search.toLowerCase()) ||
        (w.translation || '').toLowerCase().includes(search.toLowerCase())
      )
    : words;


  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 max-w-3xl mx-auto space-y-5">

          {/* Hero */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <BookMarked size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">{t('auto.your_vocabulary')}</div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">{t('auto.words_youve_learned')}</h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('vocab.bannerDesc')}
            </p>
          </div>

          {/* Search */}
          {words.length > 0 && (
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('auto.search_words_or_translations')}
                className="w-full h-11 pl-10 pr-4 rounded-lg border border-line bg-surface text-sm text-ink placeholder:text-mute focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          )}

          {recordings.failed && <p role="status" className="text-sm text-slate">{tOr(t, 'lesson.optionAudioFailed', lang === 'ar' ? 'تعذّر تشغيل التسجيل. يمكنك متابعة التعلم.' : uiText("Recording could not play. You can continue learning."))}</p>}

          {/* List */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-28 bg-surface rounded-xl border border-line animate-pulse" />
              ))}
            </div>
          ) : words.length === 0 ? (
            <div className="bg-surface rounded-xl border border-line px-6 py-16 text-center">
              <BookMarked size={48} className="text-zinc-200 mx-auto mb-4" />
              <div className="text-base font-semibold text-ink mb-1">{t('auto.no_words_yet')}</div>
              <div className="text-sm text-slate mb-5">{t('auto.start_a_course_to_build_your_vocabulary')}</div>
              <button
                onClick={() => nav('/learn')}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
              >{t('auto.go_to_learn')}</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-slate">{uiText("No words match \"")}{search}"</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((w, idx) => (
                <WordCard key={w.id || idx} word={w} onSpeak={() => recordings.play(w.audio_url)} canSpeak={recordings.allowed && !!recordingUrl(w.audio_url)} />
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function WordCard({ word, onSpeak, canSpeak }) {
  const { t, learningLang } = useLocale();
  return (
    <div className="group bg-surface rounded-xl border border-line p-5 hover:border-line hover:shadow-sm transition-all flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div dir="auto" className="text-2xl font-semibold tracking-tight text-ink">
          {word.word}
        </div>
        <button
          type="button"
          disabled={!canSpeak}
          aria-label={t('auto.listen')}
          onClick={onSpeak}
          className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100 transition shrink-0 disabled:opacity-40 disabled:cursor-default"
          title={t('auto.listen')}
        >
          <Volume2 size={16} strokeWidth={2} />
        </button>
        <HearItButton word={word.word} lang={learningLang} variant="icon" className="shrink-0" />
      </div>

      {word.pronunciation && (
        <div className="text-xs text-slate font-medium mb-2">
          {word.pronunciation}
        </div>
      )}

      <div dir="auto" className="text-sm text-ink font-medium flex-1">
        {word.translation}
      </div>

      {word.example_sentence && (
        <div dir="auto" className="text-xs text-slate italic mt-3 pt-3 border-t border-line">
          {word.example_sentence}
        </div>
      )}
    </div>
  );
}
