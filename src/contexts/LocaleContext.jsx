import { createContext, useContext, useEffect, useLayoutEffect, useState, useCallback, useMemo } from 'react';
import api from '../api/client';
import { FALLBACK } from '../i18n/fallback';
import bundledArabic from '../i18n/catalog/ar.json';
import bundledEnglish from '../i18n/catalog/en.json';

const Ctx = createContext(null);

// Optional bundled Arabic dictionary (present on branches that ship src/i18n/ar-ui.js). When it has a key
// it takes priority over the server text, exactly like before; when the file is absent nothing changes.
const optionalArabic = import.meta.glob('../i18n/ar-ui.js', { eager: true });
const arabicUi = Object.values(optionalArabic)[0]?.arabicUi || {};

// Arabic is the default (the app is made for Iraqi students); English is the second language.
const DEFAULT_LANG = 'ar';
const BUNDLED = { ar: bundledArabic, en: bundledEnglish };
const UI_LANGS = ['ar', 'en'];
const RTL = new Set(['ar', 'ku', 'fa', 'ur', 'he']);
const CACHE_KEY = (l) => `i18n:v7:${l}`;

const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const safeDel = (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

const readLang = () => {
  const l = safeGet('lang');
  return UI_LANGS.includes(l) ? l : DEFAULT_LANG;
};

// Last server strings for a language, kept on the device so the next visit paints instantly in the
// right language instead of showing keys and then switching.
const readCache = (l) => {
  try { return JSON.parse(safeGet(CACHE_KEY(l)) || 'null') || null; } catch { return null; }
};

/** Apply language + direction to <html> right away (also done by the inline script in index.html). */
const applyDocument = (l) => {
  const el = document.documentElement;
  el.lang = l;
  el.dir = RTL.has(l) ? 'rtl' : 'ltr';
};

function clearSchoolLearningChoice() {
  if (safeGet('learning_course_id') !== 'school') return;
  const language = safeGet('learning_lang');
  if (language && safeGet(`learning_course_for_${language}`) === 'school') {
    safeDel(`learning_course_for_${language}`);
  }
  safeDel('learning_course_id');
  safeDel('learning_lang');
}

export function LocaleProvider({ children }) {
  // ── UI language
  const [lang, setLangState] = useState(readLang);
  const [serverStrings, setServerStrings] = useState(() => readCache(readLang()));
  // Until the first strings for this language are known, hold back the screen (max ~2.5 s) rather than
  // painting keys. With a cached copy this is false from the first render.
  const [ready, setReady] = useState(() => !!readCache(readLang()));

  // ── Learning language / course — what the learner studies; independent of the UI language
  const [learningLang, setLearningLangState] = useState(() => { clearSchoolLearningChoice(); return safeGet('learning_lang') || null; });
  const [learningCourseId, setLearningCourseIdState] = useState(() => safeGet('learning_course_id') || null);
  const [enrollmentReady, setEnrollmentReady] = useState(() => !safeGet('token') || !!safeGet('learning_lang'));
  const [availableLanguages, setAvailableLanguages] = useState([]);

  // Direction/lang on <html> before paint, every time the language changes.
  useLayoutEffect(() => { applyDocument(lang); }, [lang]);

  const setLang = useCallback((next) => {
    const l = UI_LANGS.includes(next) ? next : DEFAULT_LANG;
    safeSet('lang', l);
    applyDocument(l);
    const cached = readCache(l);
    setServerStrings(cached);
    setReady(!!cached);
    setLangState(l);
  }, []);

  // ── Load UI strings (stale-while-revalidate)
  useEffect(() => {
    let cancelled = false;
    const gate = setTimeout(() => { if (!cancelled) setReady(true); }, 2500);
    api.get(`/i18n/translations/${lang}`)
      .then((r) => {
        if (cancelled || !r.data || typeof r.data !== 'object') return;
        setServerStrings(r.data);
        safeSet(CACHE_KEY(lang), JSON.stringify(r.data));
        safeSet('lang', lang);
      })
      .catch(() => { /* offline: cached or bundled strings are used */ })
      .finally(() => { if (!cancelled) { clearTimeout(gate); setReady(true); } });
    return () => { cancelled = true; clearTimeout(gate); };
  }, [lang]);

  // Signed-in accounts use server enrollments as the source of truth across
  // browsers and Flutter. Local storage is only a fast startup fallback.
  useEffect(() => {
    let cancelled = false;
    // Allow offline fallback after a short wait, rather than an endless splash.
    const gate = setTimeout(() => { if (!cancelled) setEnrollmentReady(true); }, 2500);
    if (!safeGet('token')) {
      setEnrollmentReady(true);
      clearTimeout(gate);
      return () => { cancelled = true; };
    }
    api.get('/enrollment/enrolled').then(({ data }) => {
      if (cancelled) return;
      const active = data?.active;
      if (active?.course_id && active.course_id !== 'school') {
        safeSet('learning_course_id', active.course_id);
        setLearningCourseIdState(active.course_id);
        if (active.language) {
          safeSet('learning_lang', active.language);
          safeSet(`learning_course_for_${active.language}`, active.course_id);
          setLearningLangState(active.language);
        }
      }
    }).catch(() => {}).finally(() => {
      if (!cancelled) {
        clearTimeout(gate);
        setEnrollmentReady(true);
      }
    });
    return () => { cancelled = true; clearTimeout(gate); };
  }, []);

  // ── Available learning languages (from the course list)
  useEffect(() => {
    // English names are the stable keys (the list is otherwise translated by the API); labels are localized in the UI.
    api.get('/learning/courses', { params: { lang: 'en' } })
      .then((r) => {
        const courses = r.data || [];
        setAvailableLanguages([...new Set(courses.map((c) => c.language).filter(Boolean))]);
      })
      .catch(() => {});
  }, []);

  const setLearningCourseId = useCallback((id) => {
    if (id === 'school') return;
    if (id) {
      safeSet('learning_course_id', id);
      const currentLanguage = safeGet('learning_lang');
      if (currentLanguage) safeSet(`learning_course_for_${currentLanguage}`, id);
      setLearningCourseIdState(id);
      // Remember the choice on the server too (other devices and the mobile app read it).
      if (safeGet('token')) api.post('/enrollment/enroll', { courseId: id }).catch(() => {});
    } else {
      safeDel('learning_course_id');
      setLearningCourseIdState(null);
    }
  }, []);

  const setLearningLang = useCallback((code) => {
    if (code) {
      safeSet('learning_lang', code);
      setLearningLangState(code);
      // Restore this language's prior course instead of deleting its selection.
      const remembered = safeGet(`learning_course_for_${code}`);
      if (remembered) safeSet('learning_course_id', remembered);
      else safeDel('learning_course_id');
      setLearningCourseIdState(remembered || null);
    } else {
      safeDel('learning_lang');
      setLearningLangState(null);
    }
  }, []);

  // Complete, versioned per-language offline catalogs ship with the app.
  // The server remains authoritative whenever its fresh dictionary arrives;
  // the smaller hand-authored fallback fills keys not yet in the API. Never
  // borrow interface strings from the *other* language during an offline load.
  const strings = useMemo(
    () => ({ ...(BUNDLED[lang] || {}), ...(FALLBACK[lang] || {}), ...(serverStrings || {}) }),
    [lang, serverStrings],
  );

  // t('key') or t('key', { n: 5 }) for templated strings like "{n} days"
  const t = useCallback((key, vars) => {
    let out = (lang === 'ar' && arabicUi[key]) || strings[key] || key;
    if (key === 'auth.welcomeDaybook') out=lang==='ar'?'مرحبًا بك في اريدو':'Welcome to Erydu';
    if (typeof out === 'string') out = out.replace(/\bDaybook\b/g, lang === 'ar' ? 'اريدو' : 'Erydu').replace(/دايبوك|داي بوك|إيريدو|إريدو/g, 'اريدو');
    if (vars && typeof out === 'string') {
      for (const [k, v] of Object.entries(vars)) {
        out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
      }
    }
    return out;
  }, [strings, lang]);

  const value = useMemo(() => ({
    lang, setLang, t,
    isRtl: RTL.has(lang),
    locale: lang, // alias — some legacy code destructures 'locale'
    learningLang, setLearningLang,
    availableLanguages,
    learningCourseId, setLearningCourseId,
    needsOnboarding: !learningLang,
  }), [lang, setLang, t, learningLang, setLearningLang, availableLanguages, learningCourseId, setLearningCourseId]);

  if (!ready || !enrollmentReady) {
    // First visit on this device: a quiet splash instead of a flash of untranslated text.
    return (
      <div role="status" aria-busy="true" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--splash-bg, #fff)' }}>
        <div style={{ width: 28, height: 28, border: '3px solid #e4e4e7', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin .8s linear infinite' }} />
        <style>{'@keyframes spin{to{transform:rotate(360deg)}} @media (prefers-reduced-motion: reduce){div[role=status] div{animation:none!important}}'}</style>
      </div>
    );
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLocale = () => useContext(Ctx);
