import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Check } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { makeUseText } from '../../lib/useText';
import { FLAGS, languageLabel } from '../../i18n/languages';

const useText = makeUseText({
  titleOnboarding: ['What do you want to learn?', 'ماذا تريد أن تتعلم؟'],
  titleChange: ['Change learning language', 'تغيير لغة التعلّم'],
  subOnboarding: ['Pick a language to begin. You can switch later.', 'اختر لغة لتبدأ. يمكنك تغييرها لاحقًا.'],
  subChange: ['Pick a new language to study.', 'اختر لغة جديدة للدراسة.'],
  start: ['Start learning', 'ابدأ التعلّم'],
  save: ['Save', 'حفظ'],
  starting: ['Starting…', 'جارٍ البدء…'],
  cancel: ['Cancel', 'إلغاء'],
  failed: ['Could not save your language. Try again.', 'تعذر حفظ اللغة. حاول مجددًا.'],
}, 'picker');

export default function LanguagePicker({ isOnboarding = true }) {
  const { lang, setLearningLang, setLearningCourseId, availableLanguages, learningLang } = useLocale();
  const { q } = useText();
  const nav = useNavigate();
  const [selected, setSelected] = useState(learningLang || null);
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      setLearningLang(selected);
      // A previously studied language resumes its saved course, across devices.
      const enrolled = await api.get('/enrollment/enrolled').then((r) => r.data?.enrolled || []).catch(() => []);
      const saved = enrolled.find((entry) => entry.language === selected);
      if (saved?.course_id) {
        setLearningCourseId(saved.course_id);
        nav(`/learn/${encodeURIComponent(saved.course_id)}`, { replace: true });
        return;
      }
      // English names are the stable keys, so ask for the untranslated list.
      try {
        const res = await api.get('/learning/courses', { params: { lang: 'en' } });
        const matching = (res.data || []).find((c) => c.language === selected);
        if (matching) {
          setLearningCourseId(matching.id);
          nav(`/learn/${matching.id}`, { replace: true });
          return;
        }
      } catch { /* fall through to the course list */ }
      nav('/learn', { replace: true });
    } catch {
      toast.error(q('failed'));
    } finally {
      setLoading(false);
    }
  };

  const langs = availableLanguages.length > 0 ? availableLanguages : ['Chinese', 'Spanish', 'French'];

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="mb-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-xl font-bold text-white">D</div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">{isOnboarding ? q('titleOnboarding') : q('titleChange')}</h1>
          <p className="mt-2 text-sm text-zinc-500">{isOnboarding ? q('subOnboarding') : q('subChange')}</p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup">
          {langs.map((name) => {
            const on = selected === name;
            return (
              <button key={name} role="radio" aria-checked={on} onClick={() => setSelected(name)}
                className={`flex items-center gap-4 rounded-xl border-2 p-4 text-start transition-all ${on ? 'border-emerald-600 bg-emerald-50' : 'border-zinc-200 bg-white hover:border-zinc-300'}`}>
                <span className="shrink-0 text-3xl">{FLAGS[name] || '🌐'}</span>
                <span className={`flex-1 text-base font-semibold ${on ? 'text-emerald-900' : 'text-zinc-900'}`}>{languageLabel(name, lang)}</span>
                {on && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"><Check size={14} strokeWidth={3} /></span>}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid gap-2 sm:mx-auto sm:max-w-sm">
          <button onClick={handleConfirm} disabled={!selected || loading}
            className="h-12 w-full rounded-lg bg-emerald-600 text-sm font-medium text-white transition hover:bg-emerald-700 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40">
            {loading ? q('starting') : isOnboarding ? q('start') : q('save')}
          </button>
          {!isOnboarding && (
            <button onClick={() => nav(-1)} className="h-12 w-full rounded-lg border border-zinc-200 bg-white text-sm font-medium text-zinc-700 transition hover:bg-zinc-50">{q('cancel')}</button>
          )}
        </div>
      </div>
    </div>
  );
}
