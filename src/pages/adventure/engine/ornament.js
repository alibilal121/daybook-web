// engine/ornament.js — illuminated manuscript frame
import { PAL } from './constants.js';

export function drawOrnamentFrame(ctx, w, h, t) {
  const M = 22, L = 120;
  ctx.save();
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.1;
  ctx.globalAlpha = 0.55;

  const corners = [
    { x: M, y: M, dx: 1, dy: 1 },
    { x: w - M, y: M, dx: -1, dy: 1 },
    { x: M, y: h - M, dx: 1, dy: -1 },
    { x: w - M, y: h - M, dx: -1, dy: -1 },
  ];

  for (const c of corners) {
    ctx.beginPath();
    ctx.moveTo(c.x + c.dx * L, c.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(c.x, c.y + c.dy * L);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(c.x + c.dx * (L - 14), c.y + c.dy * 7);
    ctx.lineTo(c.x + c.dx * 7, c.y + c.dy * 7);
    ctx.lineTo(c.x + c.dx * 7, c.y + c.dy * (L - 14));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(c.x + c.dx * (L - 4), c.y + c.dy * 4);
    ctx.quadraticCurveTo(c.x + c.dx * (L - 30), c.y + c.dy * 18, c.x + c.dx * (L - 48), c.y + c.dy * 4);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(c.x + c.dx * 4, c.y + c.dy * (L - 4));
    ctx.quadraticCurveTo(c.x + c.dx * 18, c.y + c.dy * (L - 30), c.x + c.dx * 4, c.y + c.dy * (L - 48));
    ctx.stroke();

    ctx.beginPath();
    const dx = c.x + c.dx * 3, dy = c.y + c.dy * 3;
    ctx.moveTo(dx, dy - 4);
    ctx.lineTo(dx + 4, dy);
    ctx.lineTo(dx, dy + 4);
    ctx.lineTo(dx - 4, dy);
    ctx.closePath();
    ctx.fillStyle = PAL.gold;
    ctx.fill();
  }

  ctx.globalAlpha = 0.32;
  const cx = w / 2, cy = M + 8;
  ctx.beginPath();
  ctx.moveTo(cx - 60, cy);
  ctx.quadraticCurveTo(cx - 20, cy - 10, cx, cy);
  ctx.quadraticCurveTo(cx + 20, cy - 10, cx + 60, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fillStyle = PAL.gold;
  ctx.fill();

  ctx.restore();
}
