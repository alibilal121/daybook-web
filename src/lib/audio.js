// Shared audio player with playback-rate control.
// Usage:
//   playAudio(url)              → normal speed
//   playAudio(url, 0.5)         → half speed (turtle mode)
//   playAudio(url, 1.25)        → faster
//
// Course audio links that point at the StreamElements text-to-speech service
// stopped working (the service now answers "401 No API key was found"), so
// nothing played and no error was shown. For those links the text is read from
// the link and spoken with the browser's own voice instead. Real audio files
// keep playing as before.

let currentAudio = null;

const STREAMELEMENTS_TTS = /^https:\/\/api\.streamelements\.com\/kappa\/v2\/speech\b/i;
const HAN = /[㐀-鿿]/;

/** The text and language behind a text-to-speech link, or null for a normal audio file. */
export function ttsFromUrl(url) {
  if (typeof url !== 'string' || !STREAMELEMENTS_TTS.test(url)) return null;
  try {
    const text = new URL(url).searchParams.get('text');
    if (!text || !text.trim()) return null;
    return { text, lang: HAN.test(text) ? 'zh-CN' : 'en-US' };
  } catch {
    return null;
  }
}

function speak({ text, lang }, rate) {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return false;
  try {
    synth.cancel();
    const u = new window.SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const base = lang.split('-')[0].toLowerCase();
    const voice = voices.find((v) => v.lang && v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase())
      || voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(base));
    if (voice) u.voice = voice;
    synth.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function playAudio(url, rate = 1) {
  if (!url) return;
  try {
    // Stop the previous track to avoid overlaps
    stopAudio();
    const tts = ttsFromUrl(url);
    if (tts && speak(tts, rate)) return;
    const a = new Audio(url);
    a.playbackRate = rate;
    a.play().catch(() => {});
    currentAudio = a;
  } catch {
    // ignore
  }
}

export function stopAudio() {
  if (currentAudio) {
    try { currentAudio.pause(); } catch {}
    currentAudio = null;
  }
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
  } catch {}
}
