import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';
import { arabicUi } from '../i18n/ar-ui.js';

const Ctx = createContext(null);

export function LocaleProvider({ children }) {
  // ── UI language (English, Arabic, Turkish…) — for the app chrome strings
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'ar');
  const [strings, setStrings] = useState({});
  const [isRtl, setIsRtl] = useState(() => (localStorage.getItem('lang') || 'ar') === 'ar');

  // ── Learning language (Chinese, Spanish…) — what course the user studies
  const [learningLang, setLearningLangState] = useState(
    localStorage.getItem('learning_lang') || null
  );
  const [availableLanguages, setAvailableLanguages] = useState([]);
  const [learningCourseId, setLearningCourseIdState] = useState(
    localStorage.getItem('learning_course_id') || null
  );

  // ── Load UI strings
  useEffect(() => {
    let cancelled = false;
    const rtl = lang === 'ar';
    setIsRtl(rtl);
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    localStorage.setItem('lang', lang);
    setStrings({});
    (async () => {
      try {
        const r = await api.get(`/i18n/translations/${lang}`);
        if (cancelled) return;
        setStrings(r.data || {});
        const rtl = lang === 'ar';
        setIsRtl(rtl);
        document.documentElement.lang = lang;
        document.documentElement.dir = rtl ? 'rtl' : 'ltr';
        localStorage.setItem('lang', lang);
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [lang]);

  // ── Load available learning languages (from courses)
  useEffect(() => {
    (async () => {
      try {
        const r = await api.get('/learning/courses');
        const courses = r.data || [];
        const langs = [...new Set(courses.map(c => c.language).filter(Boolean))];
        setAvailableLanguages(langs);
      } catch {}
    })();
  }, []);

  const setLearningCourseId = useCallback((id) => {
    if (id) {
      localStorage.setItem('learning_course_id', id);
      setLearningCourseIdState(id);
    } else {
      localStorage.removeItem('learning_course_id');
      setLearningCourseIdState(null);
    }
  }, []);

  const setLearningLang = useCallback((code) => {
    if (code) {
      localStorage.setItem('learning_lang', code);
      setLearningLangState(code);
      // Clear cached course — will be re-set when a course is picked
      localStorage.removeItem('learning_course_id');
      setLearningCourseIdState(null);
    } else {
      localStorage.removeItem('learning_lang');
      setLearningLangState(null);
    }
  }, []);

  // t('key') OR t('key', { n: 5 }) for templated strings like "{n} days"
  const t = (key, vars) => {
    let out = (lang === 'ar' && arabicUi[key]) || strings[key] || key;
    if (vars && typeof out === 'string') {
      for (const [k, v] of Object.entries(vars)) {
        out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
      }
    }
    return out;
  };

  return (
    <Ctx.Provider value={{
      // UI language
      lang, setLang, t, isRtl,
      locale: lang,  // alias — some legacy code destructures 'locale'
      // Learning language
      learningLang, setLearningLang,
      availableLanguages,
      learningCourseId, setLearningCourseId,
      needsOnboarding: !learningLang, // true if not chosen yet
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useLocale = () => useContext(Ctx);
