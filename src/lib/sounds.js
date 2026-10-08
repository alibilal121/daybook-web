// Procedural sound effects using Web Audio API — no external files.
// Usage:  import { sounds } from '../lib/sounds';  sounds.correct();

let ctx = null;
let muted = false;

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, duration, when = 0, type = 'sine', gain = 0.15) {
  const c = ensureCtx();
  if (!c || muted) return;
  const t0 = c.currentTime + when;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export const sounds = {
  correct() {
    // Rising "di-ding" (C5 → E5)
    tone(523.25, 0.12, 0, 'sine', 0.18);
    tone(783.99, 0.20, 0.10, 'sine', 0.18);
  },
  wrong() {
    // Soft descending "thud" (A3 → E3)
    tone(220, 0.15, 0, 'triangle', 0.15);
    tone(164.81, 0.25, 0.10, 'triangle', 0.13);
  },
  lessonComplete() {
    // Rising fanfare (C5 → E5 → G5 → C6)
    tone(523.25, 0.12, 0.00, 'sine', 0.16);
    tone(659.25, 0.12, 0.12, 'sine', 0.16);
    tone(783.99, 0.12, 0.24, 'sine', 0.16);
    tone(1046.5, 0.30, 0.36, 'sine', 0.20);
  },
  click() {
    tone(880, 0.05, 0, 'sine', 0.08);
  },
  levelUp() {
    tone(659.25, 0.10, 0.00, 'sine', 0.16);
    tone(987.77, 0.14, 0.10, 'sine', 0.16);
    tone(1318.5, 0.28, 0.24, 'sine', 0.20);
  },
  heartLoss() {
    tone(392, 0.12, 0, 'triangle', 0.14);
    tone(311.13, 0.20, 0.10, 'triangle', 0.12);
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
};
