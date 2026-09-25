// engine/grimoire.js — the floating crystal book (with wake-up animation)
import { PAL } from './constants.js';
import { rgba, mix, goldRGB } from './math.js';

export function drawGrimoire(ctx, w, h, loc, t, hot, accent, locked, current, progress) {
  const glow = locked ? 0.05 : (hot ? 0.55 : 0.22) + (current ? 0.25 : 0);
  const auraR = 160 + hot * 55 + (current ? Math.sin(t * 2.2) * 12 : 0);
  const ag = ctx.createRadialGradient(0, 0, 0, 0, 0, auraR);
  ag.addColorStop(0, rgba(accent, glow * 0.6));
  ag.addColorStop(0.4, rgba(accent, glow * 0.22));
  ag.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = ag;
  ctx.beginPath(); ctx.arc(0, 0, auraR, 0, Math.PI * 2); ctx.fill();

  const W = w * 0.5, H = h * 0.55;
  const top = -H;
  const tipTop = -H * 1.15;
  const bot = H * 0.35;
  const tipBot = H * 0.5;

  ctx.beginPath();
  ctx.moveTo(0, tipTop);
  ctx.lineTo(-W, top + 10);
  ctx.lineTo(-W, bot - 4);
  ctx.lineTo(0, tipBot);
  ctx.closePath();
  const lg = ctx.createLinearGradient(-W, 0, 0, 0);
  lg.addColorStop(0, rgba(mix(accent, { r: 255, g: 240, b: 200 }, 0.22), 0.95));
  lg.addColorStop(1, rgba(mix(accent, { r: 20, g: 20, b: 40 }, 0.28), 0.95));
  ctx.fillStyle = lg; ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, tipTop);
  ctx.lineTo(W, top + 10);
  ctx.lineTo(W, bot - 4);
  ctx.lineTo(0, tipBot);
  ctx.closePath();
  const rg = ctx.createLinearGradient(0, 0, W, 0);
  rg.addColorStop(0, rgba(mix(accent, { r: 20, g: 20, b: 40 }, 0.30), 0.95));
  rg.addColorStop(1, rgba(mix(accent, { r: 10, g: 10, b: 30 }, 0.42), 0.95));
  ctx.fillStyle = rg; ctx.fill();

  ctx.strokeStyle = rgba(mix(accent, { r: 255, g: 240, b: 210 }, 0.4), 0.95);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, tipTop); ctx.lineTo(-W, top + 10); ctx.lineTo(-W, bot - 4); ctx.lineTo(0, tipBot);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, tipTop); ctx.lineTo(W, top + 10); ctx.lineTo(W, bot - 4); ctx.lineTo(0, tipBot);
  ctx.stroke();

  ctx.strokeStyle = rgba(mix(accent, { r: 255, g: 240, b: 210 }, 0.4), 0.4);
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(0, tipTop); ctx.lineTo(0, tipBot); ctx.stroke();

  const gemY = 0 + Math.sin(t * 1.4) * 3;

  // NEW: open pages appear when the book "wakes up"
  if (!locked && hot > 0.3) {
    const openAmount = Math.min(1, (hot - 0.3) / 0.7);
    const pageW = W * 0.9 * openAmount;
    const pageH = 44 * openAmount;
    ctx.save();
    // left page
    ctx.beginPath();
    ctx.moveTo(-2, gemY - pageH * 0.18);
    ctx.lineTo(-pageW, gemY - pageH * 0.5);
    ctx.lineTo(-pageW, gemY + pageH * 0.5);
    ctx.lineTo(-2, gemY + pageH * 0.18);
    ctx.closePath();
    const pgL = ctx.createLinearGradient(-pageW, 0, 0, 0);
    pgL.addColorStop(0, `rgba(245,232,200,${0.55 * openAmount})`);
    pgL.addColorStop(1, `rgba(255,245,220,${0.92 * openAmount})`);
    ctx.fillStyle = pgL; ctx.fill();
    ctx.strokeStyle = `rgba(180,140,80,${0.55 * openAmount})`;
    ctx.lineWidth = 0.8; ctx.stroke();
    // right page
    ctx.beginPath();
    ctx.moveTo(2, gemY - pageH * 0.18);
    ctx.lineTo(pageW, gemY - pageH * 0.5);
    ctx.lineTo(pageW, gemY + pageH * 0.5);
    ctx.lineTo(2, gemY + pageH * 0.18);
    ctx.closePath();
    const pgR = ctx.createLinearGradient(0, 0, pageW, 0);
    pgR.addColorStop(0, `rgba(255,245,220,${0.92 * openAmount})`);
    pgR.addColorStop(1, `rgba(245,232,200,${0.55 * openAmount})`);
    ctx.fillStyle = pgR; ctx.fill();
    ctx.strokeStyle = `rgba(180,140,80,${0.55 * openAmount})`;
    ctx.stroke();
    ctx.restore();
  }

  const gemR = 22 * (1 + hot * 0.35);
  const gem = ctx.createRadialGradient(0, gemY, 0, 0, gemY, gemR);
  gem.addColorStop(0, rgba(mix(accent, { r: 255, g: 255, b: 255 }, 0.7), 0.95));
  gem.addColorStop(0.5, rgba(accent, 0.7));
  gem.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = gem;
  ctx.beginPath(); ctx.arc(0, gemY, gemR, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = rgba(mix(accent, { r: 255, g: 255, b: 255 }, 0.8), 0.85);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.moveTo(0, gemY);
    ctx.lineTo(Math.cos(a) * gemR * 0.55, gemY + Math.sin(a) * gemR * 0.55);
  }
  ctx.stroke();

  if (!locked) {
    ctx.save();
    const orbitSpeed = 0.6 + hot * 1.0;
    for (let i = 0; i < 4; i++) {
      const a = t * orbitSpeed + i * (Math.PI / 2);
      const rr = W + 26;
      const ox = Math.cos(a) * rr;
      const oy = Math.sin(a) * rr * 0.42 - H * 0.15;
      const depth = (Math.sin(a) + 1) * 0.5;
      const sz = 4 + depth * 2;
      ctx.globalAlpha = 0.5 + depth * 0.5;
      const g2 = ctx.createRadialGradient(ox, oy, 0, ox, oy, sz * 3);
      g2.addColorStop(0, rgba(goldRGB(), 0.6));
      g2.addColorStop(1, rgba(goldRGB(), 0));
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(ox, oy, sz * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.goldBright;
      ctx.beginPath();
      ctx.moveTo(ox, oy - sz);
      ctx.lineTo(ox + sz, oy);
      ctx.lineTo(ox, oy + sz);
      ctx.lineTo(ox - sz, oy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (locked) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = PAL.gold;
    ctx.fillStyle = PAL.gold;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -4, 6, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.rect(-8, -4, 16, 13); ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath(); ctx.arc(0, 2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (current && !locked) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const beamH = 480;
    const bg = ctx.createLinearGradient(0, tipBot, 0, tipBot + beamH);
    bg.addColorStop(0, rgba(accent, 0.55));
    bg.addColorStop(0.4, rgba(accent, 0.18));
    bg.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-14, tipBot); ctx.lineTo(14, tipBot);
    ctx.lineTo(46, tipBot + beamH); ctx.lineTo(-46, tipBot + beamH);
    ctx.closePath(); ctx.fill();

    const up = ctx.createLinearGradient(0, tipTop, 0, tipTop - 200);
    up.addColorStop(0, rgba(accent, 0.4));
    up.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = up;
    ctx.beginPath();
    ctx.moveTo(-10, tipTop); ctx.lineTo(10, tipTop);
    ctx.lineTo(30, tipTop - 200); ctx.lineTo(-30, tipTop - 200);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

}
