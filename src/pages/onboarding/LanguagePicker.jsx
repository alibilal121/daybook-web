import { uiText } from "../../lib/uiText.js";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

const FLAGS = {
  Chinese: '🇨🇳', Mandarin: '🇨🇳',
  Spanish: '🇪🇸', French: '🇫🇷', German: '🇩🇪',
  Italian: '🇮🇹', Japanese: '🇯🇵', Korean: '🇰🇷',
  Arabic: '🇸🇦', Turkish: '🇹🇷', English: '🇬🇧',
  Russian: '🇷🇺', Portuguese: '🇵🇹', Hindi: '🇮🇳',
};

export default function LanguagePicker({ isOnboarding = true }) {
  const { t } = useLocale();
  const nav = useNavigate();
  const { setLearningLang, setLearningCourseId, availableLanguages, learningLang } = useLocale();
  const [selected, setSelected] = useState(learningLang || null);
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      setLearningLang(selected);

      // Find the first course for this language and jump straight in
      try {
        const res = await api.get('/learning/courses');
        const courses = res.data || [];
        const matching = courses.find(c => c.language === selected);
        if (matching) {
          setLearningCourseId(matching.id);
          nav(`/learn/${matching.id}`, { replace: true });
          return;
        }
      } catch {}

      // Fallback — go to Learn list
      nav('/learn', { replace: true });
    } catch (e) {
      toast.error(t('auto.failed_to_save_language'));
    } finally {
      setLoading(false);
    }
  };

  const langs = availableLanguages.length > 0
    ? availableLanguages
    : ['Chinese', 'Spanish', 'French'];

  return (
    <div className="min-h-screen bg-paper">
      <div className="max-w-lg mx-auto px-6 py-12">

        {/* Brand */}
        <div className="text-center mb-10">
          <div className="w-12 h-12 mx-auto rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xl">
            D
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink mt-4">
            {isOnboarding ? uiText("What do you want to learn?") : uiText("Change learning language")}
          </h1>
          <p className="text-sm text-slate mt-2">
            {isOnboarding
              ? uiText("Pick a language to begin. You can switch later.")
              : uiText("Pick a new language to study.")}
          </p>
        </div>

        {/* Language cards */}
        <div className="space-y-2.5">
          {langs.map(lang => {
            const on = selected === lang;
            return (
              <button
                key={lang}
                onClick={() => setSelected(lang)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                  on
                    ? 'border-emerald-600 bg-emerald-50'
                    : 'border-line bg-surface hover:border-line'
                }`}
              >
                <span className="text-3xl shrink-0">
                  {FLAGS[lang] || '🌐'}
                </span>
                <span className={`flex-1 font-semibold text-base ${on ? 'text-emerald-900' : 'text-ink'}`}>
                  {lang}
                </span>
                {on && (
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="mt-8 space-y-2">
          <button
            onClick={handleConfirm}
            disabled={!selected || loading}
            className="w-full h-12 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 active:scale-[0.99] transition disabled:opacity-40 disabled:pointer-events-none"
          >
            {loading ? uiText("Starting…") : isOnboarding ? uiText("Start learning") : uiText("Save")}
          </button>
          {!isOnboarding && (
            <button
              onClick={() => nav(-1)}
              className="w-full h-12 rounded-lg border border-line bg-surface text-sm font-medium text-ink hover:bg-paper transition"
            >{t('auto.cancel')}</button>
          )}
        </div>

      </div>
    </div>
  );
}
