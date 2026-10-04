import { arabicText } from '../i18n/ar-ui.js';
/** Translate app-owned UI copy; never transform course content or user messages. */
export function uiText(text, lang = typeof document === 'undefined' ? 'en' : document.documentElement.lang) {
  return /^ar(?:-|$)/i.test(lang || '') && Object.hasOwn(arabicText, text.trim()) ? text.replace(text.trim(), () => arabicText[text.trim()]) : text;
}
