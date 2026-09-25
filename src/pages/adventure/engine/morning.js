// engine/morning.js — sky elements for the morning scene.
//
//   drawSky()      — the sky gradient, the sun and its god-rays
//   drawClouds()   — cumulus, lit from the sun side
//   drawBirds()    — flocks drifting across
//
// All three use screen-space coordinates, not world space, so they stay
// glued to the sky as the camera moves.
//
// Sun position is shared: drawClouds needs it to know which side of each
// cloud catches the light.
export const SUN = { fx: 0.78, fy: 0.62, r: 42 };

export function sunPos(w, h) {
  return { x: w * SUN.fx, y: h * SUN.fy };
}

export function drawSky(ctx, w, h, cam, t, PAL) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0.00, PAL.sky0);
  sky.addColorStop(0.35, PAL.sky1);
  sky.addColorStop(0.68, PAL.sky2);
  sky.addColorStop(1.00, PAL.sky3);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Always compute the sun position — the rays and disc below use it.
  const { x: sunX, y: sunY } = sunPos(w, h);

  if (!PAL.dark) {
    // broad atmospheric bloom around the sun
    const sunR = Math.max(w, h) * 0.55;
    const bloom = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
    bloom.addColorStop(0,    'rgba(255, 238, 198, 0.78)');
    bloom.addColorStop(0.12, 'rgba(255, 222, 166, 0.48)');
    bloom.addColorStop(0.40, 'rgba(255, 202, 134, 0.17)');
    bloom.addColorStop(1,    'rgba(255, 192, 122, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);
  }

  if (!PAL.dark) {
    /* God-rays.
       Beam edges are offset along the ray's normal. Fixed offsets make the
       width depend on the ray's heading, so beams pinch shut at some angles
       and splay at others. */
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.80 + i * 0.155 + Math.sin(t * 0.05 + i * 1.7) * 0.016;
      const len = Math.max(w, h) * 0.95;
      const halfW = 34 + (i % 3) * 26;
      const ex = sunX + Math.cos(a) * len;
      const ey = sunY + Math.sin(a) * len;
      const nx = -Math.sin(a);
      const ny = Math.cos(a);

      const grad = ctx.createLinearGradient(sunX, sunY, ex, ey);
      grad.addColorStop(0,    'rgba(255, 245, 216, 0.085)');
      grad.addColorStop(0.38, 'rgba(255, 236, 196, 0.034)');
      grad.addColorStop(1,    'rgba(255, 236, 196, 0)');
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(sunX + nx * 10, sunY + ny * 10);
      ctx.lineTo(ex + nx * halfW, ey + ny * halfW);
      ctx.lineTo(ex - nx * halfW, ey - ny * halfW);
      ctx.lineTo(sunX - nx * 10, sunY - ny * 10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (!PAL.dark) {
    // the disc itself
    const disc = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, SUN.r);
    disc.addColorStop(0,    'rgba(255, 253, 240, 0.96)');
    disc.addColorStop(0.42, 'rgba(255, 243, 200, 0.62)');
    disc.addColorStop(1,    'rgba(255, 240, 190, 0)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sunX, sunY, SUN.r, 0, Math.PI * 2);
    ctx.fill();
  }
  }

export function drawClouds(ctx, w, h, cam, t, clouds) {
  const { x: sunX, y: sunY } = sunPos(w, h);

  for (const c of clouds) {
    const px = ((t * c.speed * 18 + c.x) % (w + 600)) - 300;
    const py = h * 0.20 + (c.y / 900) * h * 0.30;

    if (px + c.r * 3.2 < 0 || px - c.r * 3.2 > w) continue;

    /* One union path, filled once.
       Filling each lobe separately multiplies alpha at every overlap, so
       every circle shows its own outline and the cloud reads as a cluster
       of bubbles. moveTo before each arc keeps the subpaths disjoint;
       nonzero winding then unions them. */
    ctx.beginPath();
    for (const l of c.lobes) {
      ctx.moveTo(px + l.dx + l.r, py + l.dy);
      ctx.arc(px + l.dx, py + l.dy, l.r, 0, Math.PI * 2);
    }

    ctx.save();
    ctx.globalAlpha = c.a;
    ctx.fillStyle = c.tone === 'white' ? '#FFFFFF' : '#FFF7E4';
    ctx.fill();

    // everything below shades the same silhouette
    ctx.clip();
    const bx = px - c.r * 3.4;
    const by = py - c.r * 2.4;
    const bw = c.r * 6.8;
    const bh = c.r * 4.8;

    // underside shade — the flat, darker bottom is what sells the volume
    const shade = ctx.createLinearGradient(px, py - c.r * 0.9, px, py + c.r * 1.15);
    shade.addColorStop(0,    'rgba(146, 120, 94, 0)');
    shade.addColorStop(0.55, 'rgba(146, 120, 94, 0.10)');
    shade.addColorStop(1,    'rgba(132, 106, 82, 0.42)');
    ctx.fillStyle = shade;
    ctx.fillRect(bx, by, bw, bh);

    // rim light on whichever side faces the sun
    const ang = Math.atan2(sunY - py, sunX - px);
    const rl = ctx.createLinearGradient(
      px - Math.cos(ang) * c.r * 1.3, py - Math.sin(ang) * c.r * 1.3,
      px + Math.cos(ang) * c.r * 1.3, py + Math.sin(ang) * c.r * 1.3
    );
    rl.addColorStop(0,    'rgba(255, 246, 218, 0)');
    rl.addColorStop(0.68, 'rgba(255, 246, 218, 0)');
    rl.addColorStop(1,    'rgba(255, 250, 232, 0.92)');
    ctx.fillStyle = rl;
    ctx.fillRect(bx, by, bw, bh);

    ctx.restore();
  }
}

export function drawBirds(ctx, w, h, cam, t, flocks) {
  ctx.save();
  ctx.lineCap = 'round';

  for (const f of flocks) {
    const baseX = ((t * f.speed + f.x) % (w + 400)) - 200;
    const baseY = h * 0.18 + (f.y / 900) * h * 0.28;

    for (const b of f.birds) {
      const bx = baseX + b.dx;
      const by = baseY + b.dy + Math.sin(t * 0.6 + b.phase) * 4;
      if (bx < -30 || bx > w + 30) continue;

      const flap = Math.sin(t * b.speed + b.phase);
      const wing = 4.4 * b.scale;
      const rise = -3.4 * b.scale;
      const fall = 2.4 * b.scale;

      // distant birds sit further back in the haze
      const a = 0.30 + b.scale * 0.46;
      ctx.strokeStyle = `rgba(62, 44, 26, ${a})`;
      ctx.lineWidth = 1.35 * b.scale;

      // one continuous stroke through both wings — two separate strokes
      // leave a visible seam at the body on round caps
      ctx.beginPath();
      ctx.moveTo(bx - wing, by + fall * (0.5 - flap * 0.3));
      ctx.quadraticCurveTo(bx - wing * 0.5, by + rise * (0.5 + flap * 0.4), bx, by);
      ctx.quadraticCurveTo(bx + wing * 0.5, by + rise * (0.5 + flap * 0.4), bx + wing, by + fall * (0.5 - flap * 0.3));
      ctx.stroke();

      if (b.scale > 0.75) {
        ctx.fillStyle = `rgba(62, 44, 26, ${Math.min(1, a + 0.1)})`;
        ctx.beginPath();
        ctx.arc(bx, by, 1.0 * b.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
// ── Stars for dark mode ────────────────────────────────────────────
// Self-contained star field — deterministic positions from the index,
// twinkling with time, parallax with camera. No external data needed.
export function drawStars(ctx, w, h, cam, t) {
  const COUNT = 150;
  const camSX = w * 0.5 - cam.x * 0.28;
  const camSY = h * 0.5 - cam.y * 0.28;
  ctx.save();
  for (let i = 0; i < COUNT; i++) {
    const h1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
    const h3 = Math.abs(Math.sin(i * 37.719) * 43758.5453) % 1;
    const r  = 0.6 + h3 * 1.5;
    const tw = i * 0.7;
    let px = ((h1 * w * 1.6 + camSX) % w); if (px < 0) px += w;
    let py = ((h2 * h * 1.6 + camSY) % h); if (py < 0) py += h;
    const twinkle = 0.5 + 0.5 * Math.sin(t * 1.6 + tw);
    ctx.globalAlpha = 0.35 + 0.65 * twinkle;
    ctx.fillStyle = '#F0E4C8';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 1.6) {
      ctx.globalAlpha *= 0.35;
      ctx.strokeStyle = '#F0E4C8';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py);
      ctx.moveTo(px, py - 4); ctx.lineTo(px, py + 4);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
