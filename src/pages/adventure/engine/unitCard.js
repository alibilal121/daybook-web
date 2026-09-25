// engine/unitCard.js
// Draws a unit (chapter) as a card with number badge, title, and progress bar.
// Replaces the grimoire for books where nodes are actually units.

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

export function drawUnitCard(ctx, cx, cy, unit, t, hot, lang) {
  hot = hot || 0;
  lang = lang || 'en';
  const W = 130, H = 170;
  const x = -W / 2, y = -H / 2;
  const isLocked  = !!unit._locked;
  const isCurrent = !!unit._current;
  const lessonCount = unit._lessonCount || 0;
  const doneCount = unit._completedCount || 0;
  const isDone = lessonCount > 0 && doneCount >= lessonCount;

  // halo behind
  if (isCurrent || hot > 0.2) {
    ctx.save();
    const haloR = 110 + hot * 40;
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
    const intensity = isCurrent ? 0.30 : 0.18 * hot;
    gr.addColorStop(0, 'rgba(255, 240, 180, ' + intensity + ')');
    gr.addColorStop(0.55, 'rgba(255, 226, 160, ' + (intensity * 0.45) + ')');
    gr.addColorStop(1, 'rgba(255, 226, 160, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // card body
  ctx.save();
  const bg = ctx.createLinearGradient(x, y, x, y + H);
  if (isLocked) {
    bg.addColorStop(0, 'rgba(210, 200, 180, 0.42)');
    bg.addColorStop(1, 'rgba(185, 175, 155, 0.52)');
  } else if (isDone) {
    bg.addColorStop(0, 'rgba(255, 250, 225, 0.96)');
    bg.addColorStop(1, 'rgba(240, 228, 190, 0.96)');
  } else if (isCurrent) {
    bg.addColorStop(0, 'rgba(255, 253, 240, 0.99)');
    bg.addColorStop(1, 'rgba(248, 232, 190, 0.99)');
  } else {
    bg.addColorStop(0, 'rgba(255, 250, 235, 0.90)');
    bg.addColorStop(1, 'rgba(243, 230, 200, 0.90)');
  }
  roundRect(ctx, x, y, W, H, 14);
  ctx.fillStyle = bg;
  ctx.fill();

  // border
  let borderCol, borderW;
  if (isCurrent) {
    borderCol = 'rgba(232, 200, 122, ' + (0.70 + hot * 0.30) + ')';
    borderW = 2.4;
  } else if (isDone) {
    borderCol = 'rgba(90, 150, 90, 0.62)';
    borderW = 1.8;
  } else if (isLocked) {
    borderCol = 'rgba(130, 115, 90, 0.42)';
    borderW = 1.4;
  } else {
    borderCol = 'rgba(184, 134, 47, ' + (0.48 + hot * 0.35) + ')';
    borderW = 1.7;
  }
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = borderW;
  roundRect(ctx, x, y, W, H, 14);
  ctx.stroke();

  if (isCurrent) {
    ctx.save();
    ctx.shadowBlur = 26;
    ctx.shadowColor = 'rgba(232, 200, 122, 0.85)';
    ctx.strokeStyle = 'rgba(232, 200, 122, 0.85)';
    ctx.lineWidth = 1.8;
    roundRect(ctx, x - 3, y - 3, W + 6, H + 6, 17);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // number badge
  const bx = x + 22, by = y + 22, R = 15;
  ctx.save();
  if (isLocked) {
    ctx.fillStyle = 'rgba(150, 138, 118, 0.55)';
  } else if (isDone) {
    const g = ctx.createLinearGradient(bx - R, by - R, bx + R, by + R);
    g.addColorStop(0, '#7CC07C');
    g.addColorStop(1, '#4A8850');
    ctx.fillStyle = g;
  } else {
    const g = ctx.createLinearGradient(bx - R, by - R, bx + R, by + R);
    g.addColorStop(0, '#F0D888');
    g.addColorStop(1, '#B8862F');
    ctx.fillStyle = g;
  }
  ctx.beginPath();
  ctx.arc(bx, by, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.9)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 14px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const num = String(unit.rank_order || unit._index + 1 || '?');
  ctx.fillText(num, bx, by + 1);
  ctx.restore();

  // title
  const title = (lang === 'ar')
    ? (unit.title_ar || unit.title_en || '')
    : (unit.title_en || unit.title_ar || '');
  if (title) {
    ctx.save();
    ctx.fillStyle = isLocked ? 'rgba(74, 58, 34, 0.48)' : '#241A0E';
    const titleFont = (lang === 'ar')
      ? '"Cairo", "Tajawal", "Noto Naskh Arabic", system-ui, sans-serif'
      : '"Cormorant Garamond", "Playfair Display", Georgia, serif';
    ctx.font = '600 15px ' + titleFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
    const words = title.split(/\s+/);
    const lines = [];
    let cur = '';
    const maxW = W - 24;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    const maxLines = 3;
    const trimmed = lines.slice(0, maxLines);
    const lineH = 17;
    const titleCY = y + H * 0.42;
    const startY = titleCY - ((trimmed.length - 1) * lineH) / 2;
    for (let i = 0; i < trimmed.length; i++) {
      ctx.fillText(trimmed[i], 0, startY + i * lineH);
    }
    ctx.restore();
  }

  // progress bar
  const barW = W - 28, barH = 6, barX = x + 14, barY = y + H - 34;
  const pct = lessonCount > 0 ? Math.min(1, doneCount / lessonCount) : 0;

  ctx.save();
  ctx.fillStyle = 'rgba(120, 90, 50, 0.20)';
  roundRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fill();
  if (pct > 0.001) {
    const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    if (isDone) {
      g.addColorStop(0, '#7CC07C');
      g.addColorStop(1, '#4A8850');
    } else {
      g.addColorStop(0, '#F0D888');
      g.addColorStop(1, '#B8862F');
    }
    ctx.fillStyle = g;
    roundRect(ctx, barX, barY, barW * pct, barH, barH / 2);
    ctx.fill();
  }
  ctx.restore();

  // lesson count label
  ctx.save();
  ctx.fillStyle = isLocked ? 'rgba(74, 58, 34, 0.45)' : 'rgba(74, 58, 34, 0.78)';
  ctx.font = '600 10px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(doneCount + '/' + lessonCount, 0, barY + barH + 12);
  ctx.restore();

  // lock icon
  if (isLocked) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.font = '18px system-ui, "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔒', x + W - 24, y + 22);
    ctx.restore();
  }

  // done checkmark
  if (isDone && !isLocked) {
    ctx.save();
    ctx.strokeStyle = '#4A8850';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ckx = x + W - 24, cky = y + 22;
    ctx.beginPath();
    ctx.moveTo(ckx - 6, cky);
    ctx.lineTo(ckx - 2, cky + 5);
    ctx.lineTo(ckx + 7, cky - 5);
    ctx.stroke();
    ctx.restore();
  }
}

export default { drawUnitCard };
