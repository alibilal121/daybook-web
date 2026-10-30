import { loadCourseVoices, resolveCourseRecording } from './courseVoices.js';

const textOf = (option) => typeof option === 'string' ? option : option?.text;
const normalized = (text) => typeof text === 'string' ? text.normalize('NFC').trim() : '';

// No TTS URLs or browser-voice fallback. Only reviewed static recordings.
export function recordingUrl(value) {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return null;
  try {
    const url = new URL(value, 'https://daybook.invalid');
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    if (!value.startsWith('/') && !value.startsWith('https://')) return null;
    if (value.startsWith('//') || /(^|\.)streamelements\.com$/i.test(url.hostname) || /(?:^|\/)tts(?:\/|\.|$)/i.test(url.pathname)) return null;
    if (!/\.(mp3|wav|ogg|m4a|webm)$/i.test(url.pathname)) return null;
    return value;
  } catch { return null; }
}

/** Indexed URLs preserve duplicate tiles and the original answer IDs/text. */
export function optionRecordings(exercise, metadata) {
  const type = exercise?.type;
  if (!['multiple-choice', 'listening', 'fill-blank', 'word-order', 'matching', 'match'].includes(type)) return null;
  if (!metadata?.lang || !Array.isArray(metadata.option_audio)) return null;
  const options = exercise?.options;
  if (!Array.isArray(options) || !options.length) return null;
  const matching = type === 'matching' || type === 'match';
  const urls = options.map((option, index) => {
    if (matching && index % 2) return null;
    const text = normalized(textOf(option));
    const matches = metadata.option_audio.filter((entry) =>
      entry?.reviewed === true && entry.lang === metadata.lang &&
      text && normalized(entry.text) === text && recordingUrl(entry.audio_url));
    // Ambiguous recordings must be resolved by the author/reviewer.
    return matches.length === 1 ? matches[0].audio_url : null;
  });
  return urls.every((url, index) => matching && index % 2 || !!url) ? urls : null;
}

let activeRecording = null;
export function createOptionPlayer(makeAudio = (url) => new Audio(url), { preserveVoice = false } = {}) {
  if (typeof window !== 'undefined') loadCourseVoices().catch(() => {});
  let current = null;
  const stop = () => {
    if (current) {
      try { current.pause(); } catch {}
      if (activeRecording === current) activeRecording = null;
      current = null;
    }
  };
  return {
    stop,
    async play(url, rate = 1, onEnded) {
      stop();
      if (!recordingUrl(url)) return false;
      let audio;
      try {
        if (activeRecording) { activeRecording.pause(); activeRecording = null; }
        audio = makeAudio(preserveVoice ? url : resolveCourseRecording(url));
        current = audio;
        activeRecording = audio;
        audio.playbackRate = Number.isFinite(rate) && rate >= .25 && rate <= 4 ? rate : 1;
        audio.onended = () => {
          if (current !== audio || activeRecording !== audio) return;
          stop(); onEnded?.();
        };
        await audio.play(); return true;
      }
      catch { if (current === audio) stop(); return false; }
    },
  };
}
