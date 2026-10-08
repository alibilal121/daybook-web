import { createOptionPlayer } from './optionAudio';

// Recorded audio only. Missing files and legacy TTS links never invoke a
// browser voice, third-party generator or paid provider.
const player = createOptionPlayer();
export function playAudio(url, rate = 1) { return player.play(url, rate); }
export function stopAudio() { player.stop(); }
