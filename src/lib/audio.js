// Shared audio player with playback-rate control.
// Usage:
//   playAudio(url)              → normal speed
//   playAudio(url, 0.5)         → half speed (turtle mode)
//   playAudio(url, 1.25)        → faster

let currentAudio = null;

export function playAudio(url, rate = 1) {
  if (!url) return;
  try {
    // Stop the previous track to avoid overlaps
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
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
}
