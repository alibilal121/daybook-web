import api from '../api/client';

/** Search published "Hear it" clips. */
export const searchClips = (q, lang, { limit = 20, offset = 0 } = {}) =>
  api.get('/clips/search', { params: { q, lang: lang || undefined, limit, offset } }).then((r) => r.data);

export const getClipSegment = (id, context = 2) =>
  api.get(`/clips/segments/${id}`, { params: { context } }).then((r) => r.data);

export const clipLanguages = () => api.get('/clips/languages').then((r) => r.data);

/** Absolute URL for an uploaded /media/… file (served by the API host). */
export function mediaUrl(path) {
  if (!path || /^https?:\/\//.test(path)) return path;
  return new URL(api.defaults.baseURL).origin + path;
}

export const RTL_LANGS = new Set(['ar', 'fa', 'ur', 'he', 'ku']);

export const LANGUAGE_NAMES = {
  zh: '中文', ar: 'العربية', en: 'English', es: 'Español', tr: 'Türkçe', fr: 'Français',
  de: 'Deutsch', it: 'Italiano', pt: 'Português', ru: 'Русский', ja: '日本語', ko: '한국어',
  fa: 'فارسی', ku: 'Kurdî', ur: 'اردو', hi: 'हिन्दी', he: 'עברית', nl: 'Nederlands', el: 'Ελληνικά',
  id: 'Bahasa Indonesia', th: 'ไทย', vi: 'Tiếng Việt', pl: 'Polski', uk: 'Українська',
};

const NAME_TO_CODE = {
  chinese: 'zh', mandarin: 'zh', japanese: 'ja', korean: 'ko', thai: 'th', vietnamese: 'vi',
  arabic: 'ar', persian: 'fa', farsi: 'fa', urdu: 'ur', hebrew: 'he', kurdish: 'ku',
  english: 'en', spanish: 'es', french: 'fr', german: 'de', italian: 'it', portuguese: 'pt',
  russian: 'ru', turkish: 'tr', dutch: 'nl', polish: 'pl', greek: 'el', hindi: 'hi',
  indonesian: 'id', ukrainian: 'uk',
};

/** Course language name or code ("Chinese", "zh-CN") → "zh". Mirrors the API. */
export function toLangCode(input) {
  if (!input) return '';
  const s = String(input).trim().toLowerCase();
  if (NAME_TO_CODE[s]) return NAME_TO_CODE[s];
  const primary = s.split(/[-_]/)[0];
  return /^[a-z]{2,3}$/.test(primary) ? primary : '';
}
