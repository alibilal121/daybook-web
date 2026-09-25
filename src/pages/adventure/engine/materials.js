// engine/materials.js — the player's chosen "focus".
//
// The focuses are the actual school books returned by
// /api/adventure/locations. Each book has an accent_color; the crystal
// in the choose stage uses that color. This file only holds the storage
// helpers and the subject → crystal-shape mapping.

export const MATERIAL_KEY = 'adventure_material';

export function readStoredMaterial() {
  try { return localStorage.getItem(MATERIAL_KEY) || null; } catch { return null; }
}
export function storeMaterial(id) {
  try { localStorage.setItem(MATERIAL_KEY, id); } catch {}
}
export function clearStoredMaterial() {
  try { localStorage.removeItem(MATERIAL_KEY); } catch {}
}

/** Deterministic small shape variety per subject, so Math and Science
 *  look visually different without hand-authoring a gem per subject. */
export function shapeForSubject(subjectCode = '') {
  const shapes = ['hex', 'diamond', 'teardrop', 'octagon'];
  let h = 0;
  for (let i = 0; i < subjectCode.length; i++) {
    h = (h * 31 + subjectCode.charCodeAt(i)) | 0;
  }
  return shapes[Math.abs(h) % shapes.length];
}

/* =====================================================================
   drawBookCrystal — a small crystal in the book's accent color.
   Called from ChooseStage and, later, from the world if we want the
   pick to travel with the rider.
   ===================================================================== */
export function drawBookCrystal(ctx, x, y, s, book, t, hot = 0, rotate = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotate);
  ctx.scale(s, s);

  const accent = hexToRgb(book.accent_color || '#E8C87A');
  const shape = shapeForSubject(book.subject_code || book.loc?.subject_code || '');

  const pulse = 0.85 + 0.15 * Math.sin(t * 2.4 + (book.bob || 0));
  const glowR = (22 + hot * 26) * pulse;

  // aura
  const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, glowR);
  aura.addColorStop(0,    `rgba(${accent.r}, ${accent.g}, ${accent.b}, 0.55)`);
  aura.addColorStop(0.55, `rgba(${accent.r}, ${accent.g}, ${accent.b}, 0.20)`);
  aura.addColorStop(1,    'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // body
  const R = 11 + hot * 3;
  ctx.beginPath();
  if (shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * R, py = Math.sin(a) * R;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  } else if (shape === 'diamond') {
    ctx.moveTo(0, -R - 1);
    ctx.lineTo(R * 0.7, 0);
    ctx.lineTo(0, R + 1);
    ctx.lineTo(-R * 0.7, 0);
  } else if (shape === 'octagon') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
      const px = Math.cos(a) * R, py = Math.sin(a) * R;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  } else {
    ctx.moveTo(0, -R - 2);
    ctx.quadraticCurveTo(R * 0.9, -R * 0.2, R * 0.55, R * 0.6);
    ctx.quadraticCurveTo(0, R + 2, -R * 0.55, R * 0.6);
    ctx.quadraticCurveTo(-R * 0.9, -R * 0.2, 0, -R - 2);
  }
  ctx.closePath();

  const body = ctx.createLinearGradient(-R, -R, R, R);
  body.addColorStop(0,    `rgba(${Math.min(255, accent.r + 80)}, ${Math.min(255, accent.g + 60)}, ${Math.min(255, accent.b + 60)}, 1)`);
  body.addColorStop(0.45, `rgb(${accent.r}, ${accent.g}, ${accent.b})`);
  body.addColorStop(1,    'rgba(0, 0, 0, 0.62)');
  ctx.fillStyle = body;
  ctx.fill();

  // centre facet
  ctx.strokeStyle = `rgba(255,255,255,0.72)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -R * 0.85);
  ctx.lineTo(0, R * 0.85);
  ctx.stroke();

  // rim highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-R * 0.5, -R * 0.7);
  ctx.quadraticCurveTo(-R * 0.8, 0, -R * 0.4, R * 0.4);
  ctx.stroke();

  // sparkle
  const sp = 0.6 + 0.4 * Math.sin(t * 3.2 + (book.bob || 0));
  ctx.globalAlpha = sp * (0.7 + hot * 0.3);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 0.9;
  const sl = R * 0.5;
  ctx.beginPath();
  ctx.moveTo(-sl, -R * 0.4); ctx.lineTo(sl, -R * 0.4);
  ctx.moveTo(0, -R * 0.4 - sl); ctx.lineTo(0, -R * 0.4 + sl);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.restore();
}

/* local hex helper so this file doesn't import from engine/math */
function hexToRgb(hex) {
  if (!hex || hex[0] !== '#') return { r: 232, g: 200, b: 122 };
  const h = hex.slice(1);
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
