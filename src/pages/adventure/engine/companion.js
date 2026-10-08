// engine/companion.js — a small floating wisp that follows the rider.
//
// Fires a thought bubble only when the rider's nearest-book proximity
// changes from far to near, with a 6s cooldown and 60% chance. Each
// line stays on screen for 4 s, fades in / out. Bilingual.
//
// All drawing is done in screen space; the caller passes the rider's
// pixel position plus some context about the nearest book.

const LINES_EN = { unlocked: [], locked: [], arrive: [] };

const LINES_AR = { unlocked: [], locked: [], arrive: [] };

// module-level state — one companion per page is fine
const state = {
  wasNear: false,
  lastFire: 0,
  line: '',
  lineAt: 0,        // performance.now() when line was set
  lineDuration: 4000,
  cooldown: 6000,
  nearbyLocked: false,
};

function pickLine(category, isAr) {
  const bank = (isAr ? LINES_AR : LINES_EN)[category];
  if (!bank || !bank.length) return '';
  return bank[(Math.random() * bank.length) | 0];
}

/* Called from the render loop. `ctx` is canvas 2d, `px/py` is the
 * rider's centre on screen, `t` is elapsed seconds since page load,
 * and `near` describes the closest book:
 *   { unlocked: bool, accentRgb: {r,g,b} }  — or null
 */
export function drawCompanion(ctx, px, py, t, near) {
  const bob    = Math.sin(t * 1.6) * 4;
  const driftX = Math.sin(t * 0.9) * 6;
  const cx = px + 46 + driftX;
  const cy = py - 46 + bob;

  // does proximity qualify for a line?
  const isNear = !!(near && (near.unlocked || near.locked));
  const now = performance.now();
  if (isNear && !state.wasNear && now - state.lastFire > state.cooldown) {
    if (Math.random() < 0.60) {
      const cat = near.locked ? 'locked' : 'unlocked';
      state.line = pickLine(cat, !!near.isAr);
      state.lineAt = now;
      state.lastFire = now;
    }
  }
  state.wasNear = isNear;

  // pick accent colour for the wisp's aura
  const accent = near && near.accentRgb
    ? near.accentRgb
    : { r: 232, g: 200, b: 122 };
  const auraR = 22 + Math.sin(t * 2.2) * 3;

  // soft glow
  ctx.save();
  const aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, auraR * 2.4);
  aura.addColorStop(0,    `rgba(${accent.r},${accent.g},${accent.b},0.55)`);
  aura.addColorStop(0.55, `rgba(${accent.r},${accent.g},${accent.b},0.20)`);
  aura.addColorStop(1,    'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, auraR * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // core
  const coreGrad = ctx.createRadialGradient(cx - 3, cy - 3, 0, cx, cy, 7);
  coreGrad.addColorStop(0, 'rgba(255,250,220,1)');
  coreGrad.addColorStop(0.6, `rgba(${Math.min(255, accent.r + 40)},${Math.min(255, accent.g + 30)},${Math.min(255, accent.b + 30)},0.95)`);
  coreGrad.addColorStop(1, `rgba(${accent.r},${accent.g},${accent.b},0.85)`);
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();

  // inner sparkle
  const sp = 0.6 + 0.4 * Math.sin(t * 4);
  ctx.globalAlpha = sp;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 0.9;
  const sl = 4.5;
  ctx.beginPath();
  ctx.moveTo(cx - sl, cy); ctx.lineTo(cx + sl, cy);
  ctx.moveTo(cx, cy - sl); ctx.lineTo(cx, cy + sl);
  ctx.stroke();
  ctx.globalAlpha = 1;


  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* Fires an arrival line — safe to call from the arrival-unlock effect. */
export function companionAnnounceArrival(isAr) {
  state.line = pickLine('arrive', !!isAr);
  state.lineAt = performance.now();
  state.lastFire = performance.now();
}

/* Reset — used when the world reloads. */
export function resetCompanion() {
  state.wasNear = false;
  state.lastFire = 0;
  state.line = '';
}

export default { drawCompanion, companionAnnounceArrival, resetCompanion };
