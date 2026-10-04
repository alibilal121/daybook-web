import { recordingUrl } from '../lib/optionAudio.js';
function metadata(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  try { return JSON.parse(value || '{}'); } catch { return {}; }
}
export function localizeMatchSupport(exercise, lang) {
  if (lang !== 'ar' || !['match','matching'].includes(exercise?.type)) return exercise;
  const ar = metadata(exercise.metadata)?.ar;
  const original = exercise.options, translated = ar?.options;
  if (!Array.isArray(original) || !Array.isArray(translated) || original.length !== translated.length ||
      original.length % 2 !== 0 || original.length === 0 ||
      translated.some((value,index) => typeof value !== 'string' || !value.trim() ||
        (index % 2 === 0 && value !== original[index]))) return exercise;
  return {...exercise, options:translated};
}
export function isUnavailableListening(exercise) {
  return exercise?.type === 'listening' &&
    !recordingUrl(exercise.audio_url);
}
