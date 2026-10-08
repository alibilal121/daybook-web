// gameShared.js — utilities shared by the three new lesson games.

export function makeAudioCtx() {
  let actx = null;
  return {
    ensure() {
      if (actx) { if (actx.state === 'suspended') actx.resume(); return actx; }
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
      return actx;
    },
    get ctx() { return actx; },
    close() { try { actx && actx.close(); } catch (e) {} actx = null; },
  };
}

export function beep(ctx, muted, freq, dur, type = 'sine', vol = 0.15, glideTo) {
  if (muted || !ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}

export function sfxCorrect(ctx, muted, combo) {
  const f = 500 + Math.min(combo, 10) * 22;
  beep(ctx, muted, f, 0.16, 'sine', 0.16, f + 260);
}
export function sfxWrong(ctx, muted) { beep(ctx, muted, 220, 0.18, 'sawtooth', 0.12, 110); }
export function sfxHit(ctx, muted)   { beep(ctx, muted, 100, 0.22, 'square', 0.14, 45); }
export function sfxOver(ctx, muted)  { beep(ctx, muted, 300, 0.55, 'sine', 0.15, 70); }
export function sfxMilestone(ctx, muted) {
  beep(ctx, muted, 523, 0.10, 'sine', 0.15, 659);
  setTimeout(() => beep(ctx, muted, 659, 0.12, 'sine', 0.15, 784), 90);
  setTimeout(() => beep(ctx, muted, 784, 0.16, 'sine', 0.16, 1046), 180);
}
export function sfxShoot(ctx, muted) { beep(ctx, muted, 760, 0.035, 'square', 0.035); }
export function sfxBounce(ctx, muted){ beep(ctx, muted, 320, 0.05, 'square', 0.05, 260); }
export function sfxWarn(ctx, muted)  { beep(ctx, muted, 180, 0.12, 'sine', 0.07, 150); }

export function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function rand(a, b) { return a + Math.random() * (b - a); }

export function normalizeStatements(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .map((s) => {
      if (typeof s === 'string') return { text: s.trim(), ok: true };
      if (s && typeof s === 'object' && typeof s.text === 'string') {
        return { text: s.text.trim(), ok: !!s.ok };
      }
      return null;
    })
    .filter((s) => s && s.text.length > 0);
}

export function normalizeQuestions(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .map((q) => {
      if (!q || typeof q !== 'object') return null;
      const question = typeof q.q === 'string' ? q.q : (typeof q.question === 'string' ? q.question : '');
      const correct = typeof q.correct === 'string' ? q.correct : '';
      const wrong = Array.isArray(q.wrong) ? q.wrong.filter((w) => typeof w === 'string') : [];
      if (!question || !correct || wrong.length < 1) return null;
      return { q: question.trim(), correct: correct.trim(), wrong: wrong.map((w) => w.trim()) };
    })
    .filter(Boolean);
}
