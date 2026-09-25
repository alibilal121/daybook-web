/* =====================================================================
   broomrider.js — flying wizard-academy rider
   ---------------------------------------------------------------------
   Self-contained canvas renderer. No imports required.

   Three original archetypes:
     'seeker'   — messy dark hair, round spectacles, owl, reaching pose
     'keeper'   — ginger hair, freckles, knit jumper, rat, both hands on
     'scholar'  — bushy hair, raised wand, floating book, cat on the tail

   Public API:
     drawBroomrider(ctx, x, y, t, phase, speed01, trail, base, hair, top,
                    bottom, accessory)
     BROOMRIDER_VARIANTS

   Coordinate contract (matches the other character styles):
     (x, y) is the character's base — feet/broom-line height.
     Head lands around y - 48. Total silhouette ~62px tall.
   ===================================================================== */

/* ---------------------------------------------------------------------
   colour utilities
   ------------------------------------------------------------------ */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function hexToRgb(hex) {
  if (typeof hex !== 'string' || hex[0] !== '#') return { r: 160, g: 140, b: 120 };
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const v = parseInt(h, 16);
  if (Number.isNaN(v)) return { r: 160, g: 140, b: 120 };
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}

function rgbToHex(r, g, b) {
  const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function darken(hex, amt = 24) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r - amt, g - amt, b - amt);
}

export function lighten(hex, amt = 24) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + amt, g + amt, b + amt);
}

export function withAlpha(hex, a) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

const GOLD = '#E8C87A';
const GOLD_BRIGHT = '#FFF0C4';
const INK = '#1A1008';

/* ---------------------------------------------------------------------
   rig constants — one place to retune the whole silhouette
   ------------------------------------------------------------------ */
const HIP_Y = -12;        // hip pivot, relative to the character base
const BROOM_Y = 2;        // broom handle axis
const SHOULDER_Y = -24;   // relative to the hip
const HEAD_Y = -36;       // relative to the hip
const HEAD_R = 9.5;

/* ---------------------------------------------------------------------
   archetypes
   ------------------------------------------------------------------ */
export const BROOMRIDER_VARIANTS = {
  seeker: {
    id: 'seeker',
    label: 'The Seeker',
    blurb: 'Spectacles, storm-dark hair, always half a broom-length ahead.',
    skin: '#F0C49C',
    hair: '#241A14',
    hairStyle: 'messy',
    robe: '#2C2B44',
    trim: GOLD,
    cape: '#1F1E34',
    scarfA: '#8E2431',
    scarfB: '#E8C87A',
    glasses: true,
    freckles: false,
    pose: 'reach',
    wand: false,
    companion: 'owl',
    leanBias: 0.11,
    wood: '#6E4223',
  },
  keeper: {
    id: 'keeper',
    label: 'The Keeper',
    blurb: 'Ginger, freckled, hand-knit jumper, grips the handle like a lifeline.',
    skin: '#F4CFAE',
    hair: '#C4571F',
    hairStyle: 'sweep',
    robe: '#3B2A2A',
    trim: '#C9A15A',
    knit: '#7C2B2B',
    cape: '#251A1A',
    scarfA: '#8E2431',
    scarfB: '#E8C87A',
    glasses: false,
    freckles: true,
    pose: 'grip',
    wand: false,
    companion: 'rat',
    leanBias: -0.03,
    wood: '#8A5A2E',
  },
  scholar: {
    id: 'scholar',
    label: 'The Scholar',
    blurb: 'Bushy hair, wand already lit, reads on the way to the duel.',
    skin: '#EFC79F',
    hair: '#6B4226',
    hairStyle: 'bushy',
    robe: '#2E3440',
    trim: GOLD,
    cape: '#1F2530',
    scarfA: '#8E2431',
    scarfB: '#E8C87A',
    glasses: false,
    freckles: false,
    pose: 'wand',
    wand: true,
    companion: 'cat',
    leanBias: 0.02,
    wood: '#5E3C22',
    book: true,
  },
};

const HAIR_TYPE_MAP = {
  short: 'messy',
  messy: 'messy',
  spiky: 'messy',
  'side-swept': 'sweep',
  sweep: 'sweep',
  bob: 'sweep',
  long: 'bushy',
  curly: 'bushy',
  bushy: 'bushy',
  afro: 'bushy',
};

function resolveVariant(base = {}, hair = null, top = null, bottom = null, accessory = undefined) {
  const key =
    base.variant ||
    base.riderVariant ||
    (base.code === 'girl' ? 'scholar' : 'seeker');

  const V = { ...(BROOMRIDER_VARIANTS[key] || BROOMRIDER_VARIANTS.seeker) };

  // user customisation always wins over the archetype defaults
  if (base.skin) V.skin = base.skin;

  const hairColor = hair?.primary || hair?.color || base.hairColor;
  if (hairColor) V.hair = hairColor;
  const hairType = hair?.type || hair?.shape;
  if (hairType && HAIR_TYPE_MAP[hairType]) V.hairStyle = HAIR_TYPE_MAP[hairType];

  if (top?.primary || top?.cloakA) V.robe = top.primary || top.cloakA;
  if (top?.trim) V.trim = top.trim;
  if (top?.cape) V.cape = top.cape;
  if (!V.cape) V.cape = darken(V.robe, 22);
  if (bottom?.color) V.scarfA = bottom.color;
  if (bottom?.accent) V.scarfB = bottom.accent;

  if (accessory === 'none' || accessory === false) V.companion = null;
  else if (typeof accessory === 'string' && ['owl', 'cat', 'rat'].includes(accessory)) {
    V.companion = accessory;
  }

  // derived shades
  V.robeDark = darken(V.robe, 34);
  V.robeLight = lighten(V.robe, 22);
  V.hairDark = darken(V.hair, 34);
  V.hairLight = lighten(V.hair, 34);
  V.skinShade = darken(V.skin, 30);
  V.scarfDark = darken(V.scarfA, 28);

  return V;
}

/* =====================================================================
   MAIN ENTRY
   ===================================================================== */
export function drawBroomrider(
  ctx, x, y, t, phase, speed01, trail,
  base = {}, hair = null, top = null, bottom = null, accessory = undefined
) {
  const V = resolveVariant(base, hair, top, bottom, accessory);
  const sp = clamp(speed01 || 0, 0, 1);
  const ph = phase || 0;

  drawSparkTrail(ctx, trail, sp);
  drawAura(ctx, x, y, t, ph, sp);

  const bob = Math.sin(t * 1.4 + ph) * 2.6;
  const lean = 0.10 + sp * 0.18 + (V.leanBias || 0);
  const wind = Math.sin(t * 2.2 + ph) * (1.4 + sp * 3.2);
  const lift = 0.5 + sp * 0.7;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  drawCape(ctx, V, wind, lift);
  drawLeg(ctx, -1, V, t, ph);
  drawBroomstick(ctx, V, t, ph, sp, wind);
  if (V.companion === 'cat') drawCat(ctx, t, ph);
  if (V.companion === 'rat') drawRat(ctx, t, ph);
  drawLeg(ctx, +1, V, t, ph);

  /* ---- upper body: one rotation for torso, arms and head ---- */
  ctx.save();
  ctx.translate(0, HIP_Y);
  ctx.rotate(lean);

  drawRobe(ctx, V, wind);
  drawScarfWrap(ctx, V);

  const backHand = toHipSpace(9, -3, lean);
  const frontHand = toHipSpace(...frontGrip(V.pose, t, ph, sp), lean);

  drawArm(ctx, -1, backHand, V, t, ph);
  drawHead(ctx, V, t, ph, wind);
  drawArm(ctx, +1, frontHand, V, t, ph);

  if (V.wand) drawWand(ctx, frontHand, t, ph, sp);

  ctx.restore();
  /* ---- end upper body ---- */

  drawScarfTail(ctx, V, t, ph, sp, lean, lift);

  if (V.companion === 'owl') drawOwl(ctx, t, sp);
  if (V.book) drawFloatingBook(ctx, t, ph);

  ctx.restore();

  drawMotes(ctx, x, y, t);
}

/* world -> hip-local (undo the lean so hands stay glued to the handle) */
function toHipSpace(wx, wy, lean) {
  const dx = wx;
  const dy = wy - HIP_Y;
  const c = Math.cos(lean);
  const s = Math.sin(lean);
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

function frontGrip(pose, t, ph, sp) {
  const drift = Math.sin(t * 1.6 + ph) * 0.7;
  if (pose === 'reach') return [25 + sp * 1.5, BROOM_Y - 2 + drift * 0.4];
  if (pose === 'wand') return [20, -15 + drift];
  return [19, BROOM_Y - 2 + drift * 0.4];
}

/* =====================================================================
   ATMOSPHERE
   ===================================================================== */
function drawSparkTrail(ctx, trail, sp) {
  if (!trail || !trail.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < trail.length; i++) {
    const p = trail[i];
    const fade = 1 - i / trail.length;
    const a = fade * fade * (0.32 + sp * 0.3);
    const r = Math.max(0.8, (4.2 - i * 0.16) * fade);

    ctx.globalAlpha = a;
    ctx.fillStyle = i % 3 === 0 ? GOLD_BRIGHT : GOLD;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 4, r, 0, Math.PI * 2);
    ctx.fill();

    if (i % 4 === 0 && r > 2.4) {
      ctx.globalAlpha = a * 0.4;
      ctx.strokeStyle = GOLD_BRIGHT;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(p.x - r * 1.4, p.y + 4);
      ctx.lineTo(p.x + r * 1.4, p.y + 4);
      ctx.moveTo(p.x, p.y + 4 - r * 1.4);
      ctx.lineTo(p.x, p.y + 4 + r * 1.4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAura(ctx, x, y, t, ph, sp) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const r = 44 + Math.sin(t * 1.5 + ph) * 2.5 + sp * 10;
  const g = ctx.createRadialGradient(x, y - 26, 0, x, y - 26, r);
  g.addColorStop(0, 'rgba(232,200,122,0)');
  g.addColorStop(0.62, 'rgba(232,200,122,0.03)');
  g.addColorStop(0.9, 'rgba(232,200,122,0.06)');
  g.addColorStop(1, 'rgba(232,200,122,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 26, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMotes(ctx, x, y, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) {
    const a = t * 0.8 + i * (Math.PI / 3);
    const rr = 36 + Math.sin(t * 1.3 + i) * 6;
    const mx = x + Math.cos(a) * rr;
    const my = y - 26 + Math.sin(a) * rr * 0.45;
    const tw = 0.45 + 0.55 * Math.sin(t * 2 + i * 1.7);
    ctx.globalAlpha = 0.3 + tw * 0.4;
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.beginPath();
    ctx.arc(mx, my, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* =====================================================================
   BROOMSTICK
   ===================================================================== */
function drawBroomstick(ctx, V, t, ph, sp, wind) {
  const flex = Math.sin(t * 1.4 + ph) * 0.5;
  const tipX = 28;
  const backX = -26;
  const yy = BROOM_Y + flex;
  const wood = V.wood;

  ctx.save();

  // soft shadow under the handle
  ctx.strokeStyle = 'rgba(20,12,6,0.5)';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(tipX, yy + 0.8);
  ctx.lineTo(backX, yy + 0.8);
  ctx.stroke();

  // handle body — tapers toward the tip
  const grad = ctx.createLinearGradient(0, yy - 3, 0, yy + 3);
  grad.addColorStop(0, lighten(wood, 44));
  grad.addColorStop(0.45, wood);
  grad.addColorStop(1, darken(wood, 40));
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(backX, yy);
  ctx.lineTo(tipX - 6, yy);
  ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tipX - 7, yy);
  ctx.lineTo(tipX, yy - 1.2);
  ctx.stroke();

  // top-edge highlight
  ctx.strokeStyle = withAlpha(lighten(wood, 70), 0.55);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(backX + 2, yy - 1.1);
  ctx.lineTo(tipX - 7, yy - 1.1);
  ctx.stroke();

  // grain
  ctx.strokeStyle = 'rgba(35,18,8,0.38)';
  ctx.lineWidth = 0.35;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(backX + 4, yy + i * 0.7);
    ctx.lineTo(tipX - 9, yy + i * 0.7);
    ctx.stroke();
  }

  // brass bands
  ctx.fillStyle = V.trim;
  [tipX - 9, -4].forEach((bx) => {
    ctx.beginPath();
    ctx.ellipse(bx, yy, 1.3, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = withAlpha(GOLD_BRIGHT, 0.7);
  ctx.beginPath();
  ctx.ellipse(tipX - 9, yy - 0.9, 0.8, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // bristle collar (leather wrap)
  ctx.fillStyle = '#4A3324';
  ctx.beginPath();
  ctx.ellipse(backX + 1, yy, 2.6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,190,140,0.35)';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(backX + 1, yy - 3.4);
  ctx.lineTo(backX + 1, yy + 3.4);
  ctx.stroke();

  // bristles — compact, strandy fan
  const tipBX = backX - 17;
  const n = 22;
  for (let i = 0; i < n; i++) {
    const row = i / (n - 1) - 0.5;          // -0.5 .. 0.5
    const spread = row * 7.6;
    const curl = wind * 0.28 + row * 1.6;
    const shade = 1 - Math.abs(row) * 0.7;
    const jag = (i % 3) * 1.6;
    const r = Math.round(150 * shade + 40);
    const g = Math.round(108 * shade + 28);
    const b = Math.round(64 * shade + 18);
    ctx.strokeStyle = `rgb(${r},${g},${b})`;
    ctx.lineWidth = 0.65 + (1 - Math.abs(row)) * 0.45;
    ctx.beginPath();
    ctx.moveTo(backX, yy + row * 1.4);
    ctx.quadraticCurveTo(
      backX - 8, yy + spread * 0.5 + curl * 0.5,
      tipBX + jag + Math.abs(row) * 3.5, yy + spread + curl
    );
    ctx.stroke();
  }

  // a few dark strands for depth
  ctx.strokeStyle = 'rgba(46,28,12,0.65)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 5; i++) {
    const row = (i / 4 - 0.5) * 0.9;
    ctx.beginPath();
    ctx.moveTo(backX, yy + row * 1.4);
    ctx.quadraticCurveTo(backX - 8, yy + row * 4.2, tipBX + 3, yy + row * 8.4 + wind * 0.2);
    ctx.stroke();
  }

  // underside shadow
  ctx.strokeStyle = 'rgba(30,16,6,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(backX - 1, yy + 2.8);
  ctx.quadraticCurveTo(backX - 9, yy + 5, tipBX + 5, yy + 5.4);
  ctx.stroke();

  // stirrup straps
  ctx.strokeStyle = '#3A2A1F';
  ctx.lineWidth = 0.9;
  [-8, 10].forEach((sx) => {
    ctx.beginPath();
    ctx.arc(sx, yy + 3.2, 2.2, Math.PI * 1.08, Math.PI * 2.12);
    ctx.stroke();
  });

  // exhaust dust at speed
  if (sp > 0.22) {
    const count = Math.floor(sp * 9);
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const a = (t * 3 + i * 2.1) % (Math.PI * 2);
      const rr = 2 + ((t * 14 + i * 7) % 10);
      ctx.globalAlpha = 0.45 * sp * (1 - rr / 12);
      ctx.fillStyle = i % 2 ? GOLD_BRIGHT : GOLD;
      ctx.beginPath();
      ctx.arc(tipBX - rr, yy + Math.sin(a) * 5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.restore();
}

/* =====================================================================
   LIMBS
   ===================================================================== */
function drawLeg(ctx, side, V, t, ph) {
  const sway = Math.sin(t * 1.6 + ph + side) * 0.7;
  const hipX = side * 3.6;
  const hipY = HIP_Y + 1;
  const kneeX = side * 11;
  const kneeY = -4.5 + sway * 0.4;
  const ankX = side * 9.5;
  const ankY = BROOM_Y - 1;

  const near = side > 0;
  const cloth = near ? V.robeDark : darken(V.robeDark, 16);

  // trouser
  ctx.strokeStyle = cloth;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.quadraticCurveTo(kneeX + side * 1.5, kneeY - 2, kneeX, kneeY);
  ctx.stroke();

  // boot shaft
  ctx.strokeStyle = near ? '#3A2A20' : '#2C2019';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(kneeX, kneeY);
  ctx.quadraticCurveTo(kneeX + side * 0.5, ankY - 3, ankX, ankY);
  ctx.stroke();

  // boot cuff
  ctx.fillStyle = near ? '#54402F' : '#3F2F23';
  ctx.beginPath();
  ctx.ellipse(kneeX, kneeY + 0.5, 2.6, 1.4, side * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // foot
  ctx.fillStyle = near ? '#2A1E18' : '#20160F';
  ctx.beginPath();
  ctx.ellipse(ankX + side * 1.6, ankY + 0.6, 3.6, 2, side * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,225,180,0.16)';
  ctx.beginPath();
  ctx.ellipse(ankX + side * 1.4, ankY - 0.3, 2.6, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawArm(ctx, side, hand, V, t, ph) {
  const sway = Math.sin(t * 1.6 + ph + side * 0.6) * 0.5;
  const sx = side * 6.2;
  const sy = SHOULDER_Y + 1 + sway * 0.4;
  const hx = hand.x;
  const hy = hand.y;

  // elbow offset along the shoulder→hand normal
  const dx = hx - sx;
  const dy = hy - sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const bend = side > 0 ? 3.4 : -2.8;
  const ex = (sx + hx) / 2 + nx * bend;
  const ey = (sy + hy) / 2 + ny * bend;

  const sleeve = side > 0 ? V.robe : darken(V.robe, 18);

  // sleeve — outer
  ctx.strokeStyle = darken(sleeve, 28);
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(ex, ey, hx, hy);
  ctx.stroke();

  // sleeve — inner light
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(ex, ey, hx, hy);
  ctx.stroke();

  // top highlight
  ctx.strokeStyle = withAlpha(lighten(sleeve, 60), 0.3);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 1.4);
  ctx.quadraticCurveTo(ex, ey - 1.4, hx - dx * 0.18, hy - 1.2);
  ctx.stroke();

  // cuff
  const ca = Math.atan2(hy - ey, hx - ex);
  ctx.save();
  ctx.translate(hx - Math.cos(ca) * 2.6, hy - Math.sin(ca) * 2.6);
  ctx.rotate(ca);
  ctx.fillStyle = V.trim;
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.4, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // hand
  ctx.fillStyle = V.skin;
  ctx.beginPath();
  ctx.ellipse(hx, hy, 2.1, 1.9, ca, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = withAlpha(V.skinShade, 0.55);
  ctx.beginPath();
  ctx.ellipse(hx, hy + 1, 1.9, 0.8, ca, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = withAlpha(darken(V.skin, 55), 0.7);
  ctx.lineWidth = 0.4;
  for (let k = -1; k <= 1; k++) {
    ctx.beginPath();
    ctx.moveTo(hx - 1.4, hy + k * 0.75);
    ctx.lineTo(hx + 1.4, hy + k * 0.75);
    ctx.stroke();
  }
}

/* =====================================================================
   TORSO
   ===================================================================== */
function drawRobe(ctx, V, wind) {
  const g = ctx.createLinearGradient(0, SHOULDER_Y - 3, 0, 6);
  g.addColorStop(0, V.robeLight);
  g.addColorStop(0.55, V.robe);
  g.addColorStop(1, V.robeDark);

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-8, SHOULDER_Y);
  ctx.quadraticCurveTo(-9.6, SHOULDER_Y + 9, -8.6, SHOULDER_Y + 16);
  ctx.quadraticCurveTo(-9, -4, -9.6, 1.5);
  ctx.lineTo(9, 1.5);
  ctx.quadraticCurveTo(8.4, -4, 8.6, SHOULDER_Y + 16);
  ctx.quadraticCurveTo(9.6, SHOULDER_Y + 9, 8, SHOULDER_Y);
  ctx.quadraticCurveTo(0, SHOULDER_Y - 3.2, -8, SHOULDER_Y);
  ctx.closePath();
  ctx.fill();

  // knit jumper panel (keeper only)
  if (V.knit) {
    ctx.fillStyle = V.knit;
    ctx.beginPath();
    ctx.moveTo(-7.4, SHOULDER_Y + 1.5);
    ctx.quadraticCurveTo(-8.6, SHOULDER_Y + 10, -7.8, -6);
    ctx.lineTo(7.8, -6);
    ctx.quadraticCurveTo(8.6, SHOULDER_Y + 10, 7.4, SHOULDER_Y + 1.5);
    ctx.quadraticCurveTo(0, SHOULDER_Y - 1, -7.4, SHOULDER_Y + 1.5);
    ctx.closePath();
    ctx.fill();

    // cable-knit diamonds
    ctx.strokeStyle = withAlpha(lighten(V.knit, 60), 0.4);
    ctx.lineWidth = 0.6;
    for (let i = 0; i < 3; i++) {
      const yy = SHOULDER_Y + 6 + i * 5.5;
      ctx.beginPath();
      ctx.moveTo(-4.5, yy);
      ctx.lineTo(0, yy - 2.4);
      ctx.lineTo(4.5, yy);
      ctx.lineTo(0, yy + 2.4);
      ctx.closePath();
      ctx.stroke();
    }
    // ribbed hem
    ctx.strokeStyle = withAlpha(darken(V.knit, 30), 0.8);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7.8, -6.4);
    ctx.lineTo(7.8, -6.4);
    ctx.stroke();
  }

  // robe placket + fold lines
  ctx.strokeStyle = withAlpha(V.robeDark, 0.75);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-3.4, SHOULDER_Y + 5);
  ctx.quadraticCurveTo(-4.4, -6, -5, 3);
  ctx.moveTo(3.4, SHOULDER_Y + 5);
  ctx.quadraticCurveTo(4.4, -6, 5, 3);
  ctx.stroke();

  // shoulder highlight
  ctx.fillStyle = 'rgba(255,230,190,0.12)';
  ctx.beginPath();
  ctx.ellipse(-3, SHOULDER_Y + 2, 4.5, 2.2, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // brass clasp
  ctx.fillStyle = V.trim;
  ctx.beginPath();
  ctx.arc(0, SHOULDER_Y + 4.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // wind-lifted hem
  ctx.fillStyle = V.robeDark;
  ctx.beginPath();
  ctx.moveTo(-9.6, 1.5);
  ctx.lineTo(-12.6 - wind * 0.6, 5.4 + wind * 0.3);
  ctx.lineTo(-6.6, 3.4);
  ctx.lineTo(-2.8, 5.6);
  ctx.lineTo(0.6, 3.4);
  ctx.lineTo(4, 5.6);
  ctx.lineTo(7, 3.4);
  ctx.lineTo(10.4 - wind * 0.3, 5.2);
  ctx.lineTo(9, 1.5);
  ctx.closePath();
  ctx.fill();
}

/* =====================================================================
   SCARF
   ===================================================================== */
function drawScarfWrap(ctx, V) {
  const ny = SHOULDER_Y - 1.5;
  ctx.fillStyle = V.scarfA;
  ctx.beginPath();
  ctx.ellipse(0, ny, 6.4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, ny, 6.4, 3.2, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = V.scarfB;
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * 3 - 0.6, ny - 4, 1.4, 8);
  }
  ctx.restore();

  ctx.strokeStyle = withAlpha(V.scarfDark, 0.7);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.ellipse(0, ny, 6.4, 3.2, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawScarfTail(ctx, V, t, ph, sp, lean, lift) {
  // anchor at the nape of the neck, in world space, following the lean
  const c = Math.cos(lean);
  const s = Math.sin(lean);
  const nx = -3.5;
  const ny = SHOULDER_Y + 1;
  const ax = nx * c - ny * s;
  const ay = HIP_Y + nx * s + ny * c;

  const segs = 5;
  const step = 3.8 + sp * 1.6;

  // centreline
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const px = ax - i * step;
    const wave = Math.sin(t * 2.3 + ph + i * 0.72) * (0.7 + i * 0.7);
    const py = ay - wave + i * 0.85 - lift * i * 0.18;
    pts.push({ x: px, y: py, h: 3.2 - i * 0.32 });
  }

  // continuous ribbon
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y - pts[0].h);
  for (let i = 1; i <= segs; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    ctx.quadraticCurveTo((p0.x + p1.x) / 2, p0.y - p0.h, p1.x, p1.y - p1.h);
  }
  for (let i = segs; i > 0; i--) {
    const p0 = pts[i];
    const p1 = pts[i - 1];
    ctx.quadraticCurveTo((p0.x + p1.x) / 2, p0.y + p0.h, p1.x, p1.y + p1.h);
  }
  ctx.closePath();

  ctx.fillStyle = V.scarfA;
  ctx.fill();

  // stripes, clipped to the ribbon
  ctx.clip();
  ctx.fillStyle = V.scarfB;
  for (let i = 1; i <= segs; i += 2) {
    const p = pts[i];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x));
    ctx.fillRect(-step * 0.5, -6, step * 0.55, 12);
    ctx.restore();
  }

  // shading along the lower edge
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y + pts[0].h);
  for (let i = 1; i <= segs; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    ctx.quadraticCurveTo((p0.x + p1.x) / 2, p0.y + p0.h, p1.x, p1.y + p1.h);
  }
  for (let i = segs; i >= 0; i--) {
    ctx.lineTo(pts[i].x, pts[i].y + pts[i].h * 0.35);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // fringe at the very end
  const last = pts[segs];
  ctx.strokeStyle = V.scarfB;
  ctx.lineWidth = 0.7;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(last.x, last.y + i * 0.95);
    ctx.lineTo(last.x - 3.4, last.y + i * 1.6);
    ctx.stroke();
  }
}

/* =====================================================================
   CAPE
   ===================================================================== */
function drawCape(ctx, V, wind, lift) {
  const outer = V.cape || darken(V.robe, 22);
  const topY = HIP_Y + SHOULDER_Y + 2;
  const w = wind * 0.8;

  ctx.save();

  // tapered sheet streaming off the shoulders
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.moveTo(-3, topY + 1);
  ctx.quadraticCurveTo(-12 - w, topY + 2 - lift, -21 - w * 1.6, topY + 7 - lift * 1.3);
  ctx.quadraticCurveTo(-25 - w * 1.8, topY + 10, -20 - w * 1.2, topY + 12.5);
  ctx.quadraticCurveTo(-12 - w * 0.7, topY + 15, -5.5, topY + 14.5);
  ctx.quadraticCurveTo(-3.4, topY + 8, -3, topY + 2);
  ctx.closePath();
  ctx.fill();

  // lining catching the light along the top fold
  ctx.fillStyle = withAlpha(lighten(outer, 66), 0.26);
  ctx.beginPath();
  ctx.moveTo(-3, topY + 1);
  ctx.quadraticCurveTo(-12 - w, topY + 1.5 - lift, -20 - w * 1.6, topY + 6 - lift * 1.3);
  ctx.quadraticCurveTo(-14 - w, topY + 7.5, -3.4, topY + 5);
  ctx.closePath();
  ctx.fill();

  // two quiet folds, parallel to the flow
  ctx.strokeStyle = withAlpha(darken(outer, 40), 0.55);
  ctx.lineWidth = 0.55;
  for (let i = 0; i < 2; i++) {
    const off = 7 + i * 6;
    ctx.beginPath();
    ctx.moveTo(-off * 0.55 - w * 0.3, topY + 4 + i);
    ctx.quadraticCurveTo(-off - w, topY + 9, -off - 2 - w * 1.1, topY + 13.5 - i);
    ctx.stroke();
  }

  // trim along the trailing hem
  ctx.strokeStyle = withAlpha(V.trim, 0.35);
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(-20 - w * 1.2, topY + 12.5);
  ctx.quadraticCurveTo(-12 - w * 0.7, topY + 15, -5.5, topY + 14.5);
  ctx.stroke();

  ctx.restore();
}

/* =====================================================================
   HEAD
   ===================================================================== */
function drawHead(ctx, V, t, ph, wind) {
  const cx = 0;
  const cy = HEAD_Y;
  const r = HEAD_R;
  const blink = (t * 1.05 + ph) % 5.2 < 0.13;

  // neck
  ctx.fillStyle = V.skinShade;
  ctx.beginPath();
  ctx.moveTo(-2.9, cy + r - 1);
  ctx.lineTo(2.9, cy + r - 1);
  ctx.lineTo(2.4, cy + r + 3.5);
  ctx.lineTo(-2.4, cy + r + 3.5);
  ctx.closePath();
  ctx.fill();

  drawHairBack(ctx, cx, cy, r, V, wind);

  // ears
  ctx.fillStyle = V.skin;
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.ellipse(cx + s * (r - 0.6), cy + 1.4, 1.6, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = withAlpha(V.skinShade, 0.75);
  ctx.lineWidth = 0.4;
  [-1, 1].forEach((s) => {
    ctx.beginPath();
    ctx.arc(cx + s * (r - 0.6), cy + 1.4, 0.9, 0, Math.PI * 2);
    ctx.stroke();
  });

  // face — slightly tapered jaw, not a flat circle
  ctx.fillStyle = V.skin;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy - 1);
  ctx.quadraticCurveTo(cx - r, cy - r - 1.5, cx, cy - r - 1.5);
  ctx.quadraticCurveTo(cx + r, cy - r - 1.5, cx + r, cy - 1);
  ctx.quadraticCurveTo(cx + r - 0.3, cy + 5.5, cx, cy + r + 0.6);
  ctx.quadraticCurveTo(cx - r + 0.3, cy + 5.5, cx - r, cy - 1);
  ctx.closePath();
  ctx.fill();

  // core shadow, left side
  ctx.fillStyle = withAlpha(V.skinShade, 0.26);
  ctx.beginPath();
  ctx.ellipse(cx - 4.4, cy + 1.5, 3.2, r * 0.72, 0.12, 0, Math.PI * 2);
  ctx.fill();

  // cheek warmth
  ctx.fillStyle = 'rgba(216,116,96,0.24)';
  ctx.beginPath();
  ctx.ellipse(cx - 5, cy + 2.6, 2.2, 1.3, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 5, cy + 2.6, 2.2, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // chin/jaw light
  ctx.fillStyle = 'rgba(255,248,235,0.26)';
  ctx.beginPath();
  ctx.ellipse(cx + 1.8, cy + 5.4, 2.8, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (V.freckles) {
    ctx.fillStyle = 'rgba(150,80,45,0.5)';
    const pts = [[-5.2, 2.2], [-3.6, 3.1], [-6.2, 3.4], [5.2, 2.2], [3.6, 3.1], [6.2, 3.4], [0, 4]];
    pts.forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(cx + px, cy + py, 0.42, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const eyeY = cy - 0.4;
  const eyeX = 3.3;

  // eyes
  if (!blink) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx - eyeX, eyeY, 2.4, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + eyeX, eyeY, 2.4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    const gaze = Math.sin(t * 0.7 + ph) * 0.35;
    ctx.fillStyle = V.eye || '#2E5E3A';
    ctx.beginPath();
    ctx.arc(cx - eyeX + 0.45 + gaze, eyeY + 0.2, 1.35, 0, Math.PI * 2);
    ctx.arc(cx + eyeX + 0.45 + gaze, eyeY + 0.2, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx - eyeX + 0.45 + gaze, eyeY + 0.2, 0.7, 0, Math.PI * 2);
    ctx.arc(cx + eyeX + 0.45 + gaze, eyeY + 0.2, 0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(cx - eyeX - 0.3, eyeY - 0.8, 0.52, 0, Math.PI * 2);
    ctx.arc(cx + eyeX - 0.3, eyeY - 0.8, 0.52, 0, Math.PI * 2);
    ctx.fill();

    // lash line
    ctx.strokeStyle = withAlpha(V.hairDark, 0.85);
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(cx - eyeX, eyeY, 2.4, Math.PI * 1.08, Math.PI * 1.92);
    ctx.arc(cx + eyeX, eyeY, 2.4, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - eyeX - 2, eyeY);
    ctx.quadraticCurveTo(cx - eyeX, eyeY + 1, cx - eyeX + 2, eyeY);
    ctx.moveTo(cx + eyeX - 2, eyeY);
    ctx.quadraticCurveTo(cx + eyeX, eyeY + 1, cx + eyeX + 2, eyeY);
    ctx.stroke();
  }

  // brows
  ctx.strokeStyle = V.hairDark;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(cx - 5.7, cy - 4.4);
  ctx.quadraticCurveTo(cx - 3.4, cy - 5.4, cx - 1.2, cy - 4.6);
  ctx.moveTo(cx + 1.2, cy - 4.6);
  ctx.quadraticCurveTo(cx + 3.4, cy - 5.4, cx + 5.7, cy - 4.4);
  ctx.stroke();

  // spectacles
  if (V.glasses) {
    const lens = 3.2;
    ctx.fillStyle = 'rgba(178,216,255,0.18)';
    ctx.beginPath();
    ctx.arc(cx - eyeX, eyeY, lens, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + eyeX, eyeY, lens, 0, Math.PI * 2);
    ctx.fill();

    // glare
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(cx - eyeX, eyeY, lens - 1, Math.PI * 1.15, Math.PI * 1.55);
    ctx.arc(cx + eyeX, eyeY, lens - 1, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();

    ctx.strokeStyle = '#2A2118';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx - eyeX, eyeY, lens, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeX, eyeY, lens, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - eyeX + lens, eyeY - 0.4);
    ctx.quadraticCurveTo(cx, eyeY - 1.2, cx + eyeX - lens, eyeY - 0.4);
    ctx.stroke();

    // temples
    ctx.beginPath();
    ctx.moveTo(cx - eyeX - lens, eyeY - 0.2);
    ctx.lineTo(cx - r + 0.4, eyeY + 0.8);
    ctx.moveTo(cx + eyeX + lens, eyeY - 0.2);
    ctx.lineTo(cx + r - 0.4, eyeY + 0.8);
    ctx.stroke();
  }

  // nose
  ctx.strokeStyle = withAlpha(V.skinShade, 0.8);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(cx + 0.4, cy + 1.4);
  ctx.quadraticCurveTo(cx + 1.3, cy + 3, cx + 0.1, cy + 3.2);
  ctx.stroke();

  // mouth — small confident smile, wind-tugged
  ctx.strokeStyle = '#8A3F30';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(cx - 1.8, cy + 5.4);
  ctx.quadraticCurveTo(cx + 0.6, cy + 6.8, cx + 2.8, cy + 5.3);
  ctx.stroke();

  drawHairFront(ctx, cx, cy, r, V, wind);
}

/* ---------- hair: back mass ---------- */
function drawHairBack(ctx, cx, cy, r, V, wind) {
  const w = wind * 0.5;
  ctx.fillStyle = V.hairDark;

  if (V.hairStyle === 'bushy') {
    // big volume: overlapping lobes swept back
    const lobes = [
      [-r - 3 - w, -2, 7.5, 8],
      [-r - 1 - w * 0.7, 4, 6.5, 7],
      [-2, -r - 2, 8, 6.5],
      [r - 4, -r + 0.5, 6.5, 6],
      [-r - 6 - w * 1.4, 2, 5.5, 5.5],
      [-r + 1, 9, 5.5, 5],
    ];
    lobes.forEach(([ox, oy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = V.hair;
    [[-r - 2 - w, -1, 6, 6.5], [-1, -r - 1.5, 6.8, 5.4]].forEach(([ox, oy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    return;
  }

  if (V.hairStyle === 'sweep') {
    ctx.beginPath();
    ctx.arc(cx, cy, r + 1.2, Math.PI * 0.08, Math.PI * 1.02);
    ctx.quadraticCurveTo(cx - r - 5 - w, cy + 4, cx - r - 8 - w * 1.6, cy + 1);
    ctx.quadraticCurveTo(cx - r - 3, cy + 6, cx - r + 1, cy + 7);
    ctx.closePath();
    ctx.fill();
    return;
  }

  // messy — jagged mass with wind-torn points
  ctx.beginPath();
  ctx.moveTo(cx + r + 0.5, cy - 1);
  ctx.quadraticCurveTo(cx + r, cy - r - 4, cx, cy - r - 4.5);
  ctx.quadraticCurveTo(cx - r, cy - r - 3, cx - r - 1.5, cy - 1);
  ctx.lineTo(cx - r - 5 - w, cy - 3);
  ctx.lineTo(cx - r - 2, cy + 2);
  ctx.lineTo(cx - r - 6 - w * 1.3, cy + 3);
  ctx.lineTo(cx - r - 1, cy + 6);
  ctx.lineTo(cx - r - 3 - w, cy + 8);
  ctx.lineTo(cx + r - 2, cy + 5);
  ctx.closePath();
  ctx.fill();
}

/* ---------- hair: front / fringe ---------- */
function drawHairFront(ctx, cx, cy, r, V, wind) {
  const w = wind * 0.42;
  ctx.fillStyle = V.hair;

  // skull cap
  ctx.beginPath();
  ctx.moveTo(cx - r - 0.4, cy - 0.5);
  ctx.quadraticCurveTo(cx - r - 0.4, cy - r - 3, cx, cy - r - 3);
  ctx.quadraticCurveTo(cx + r + 0.4, cy - r - 3, cx + r + 0.4, cy - 0.5);
  ctx.quadraticCurveTo(cx + r - 1, cy - 4.5, cx, cy - 5);
  ctx.quadraticCurveTo(cx - r + 1, cy - 4.5, cx - r - 0.4, cy - 0.5);
  ctx.closePath();
  ctx.fill();

  if (V.hairStyle === 'messy') {
    // wind-blown spikes over the brow
    const spikes = [
      [-7.5, -5.5, -9 - w, -11 - w, -4.5, -6.5],
      [-4, -6.5, -3.5 - w * 0.5, -13 - w, -0.8, -7],
      [-0.5, -7, 2 + w * 0.6, -12.5 - w, 3.5, -6.6],
      [3, -6.6, 7 + w, -11 - w * 1.2, 7.5, -5],
      [6.5, -5, 10.5 + w * 1.3, -8 - w, 9, -2.5],
    ];
    ctx.fillStyle = V.hair;
    spikes.forEach(([x1, y1, mx, my, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(cx + x1, cy + y1);
      ctx.quadraticCurveTo(cx + mx, cy + my, cx + x2, cy + y2);
      ctx.quadraticCurveTo(cx + (x1 + x2) / 2, cy + (y1 + y2) / 2 + 2.4, cx + x1, cy + y1);
      ctx.closePath();
      ctx.fill();
    });
    // trailing strands
    ctx.strokeStyle = V.hair;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 2 + i * 3, cy - 8);
      ctx.quadraticCurveTo(cx - 8 - w * 1.6 - i, cy - 11 - i, cx - 13 - w * 2 - i * 1.5, cy - 8 - i * 1.5);
      ctx.stroke();
    }
  } else if (V.hairStyle === 'sweep') {
    // deep side part, swept across and back
    ctx.fillStyle = V.hair;
    ctx.beginPath();
    ctx.moveTo(cx - r - 0.5, cy - 0.5);
    ctx.quadraticCurveTo(cx - 6, cy - 8, cx - 1, cy - 9);
    ctx.quadraticCurveTo(cx + 5, cy - 9.5, cx + 8 + w, cy - 6 - w * 0.6);
    ctx.quadraticCurveTo(cx + 10 + w, cy - 3, cx + r, cy - 1);
    ctx.quadraticCurveTo(cx + 6, cy - 5.5, cx + 1, cy - 5);
    ctx.quadraticCurveTo(cx - 4, cy - 4.5, cx - r + 0.5, cy + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = V.hair;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 7);
    ctx.quadraticCurveTo(cx + 11 + w, cy - 9 - w, cx + 14 + w * 1.4, cy - 6);
    ctx.stroke();
  } else {
    // bushy — curls crowding the forehead
    ctx.fillStyle = V.hair;
    const curls = [[-7, -6, 3.4], [-3.4, -8, 3.6], [0.6, -8.6, 3.6], [4.4, -7.4, 3.4], [7.6, -4.6, 3]];
    curls.forEach(([ox, oy, rr]) => {
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, rr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = withAlpha(V.hairDark, 0.55);
    ctx.lineWidth = 0.6;
    curls.forEach(([ox, oy, rr]) => {
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, rr * 0.55, Math.PI * 0.2, Math.PI * 1.5);
      ctx.stroke();
    });
  }

  // sheen
  ctx.fillStyle = withAlpha(V.hairLight, 0.5);
  ctx.beginPath();
  ctx.ellipse(cx + 1.2, cy - 7.4, 3.6, 1.3, 0.18, 0, Math.PI * 2);
  ctx.fill();
}

/* =====================================================================
   WAND
   ===================================================================== */
function drawWand(ctx, hand, t, ph, sp) {
  const len = 15;
  const angle = -0.55 + Math.sin(t * 1.5 + ph) * 0.06;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);

  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(angle);

  ctx.strokeStyle = '#2E1A0C';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.strokeStyle = '#8A5630';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-3, -0.3);
  ctx.lineTo(len - 1, -0.3);
  ctx.stroke();

  // grip binding
  ctx.strokeStyle = '#40281A';
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-1 + i * 1.6, -1.2);
    ctx.lineTo(-1 + i * 1.6, 1.2);
    ctx.stroke();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(len, 0, 0, len, 0, 9);
  g.addColorStop(0, `rgba(255,244,214,${0.9 * pulse})`);
  g.addColorStop(0.45, `rgba(232,200,122,${0.32 * pulse})`);
  g.addColorStop(1, 'rgba(232,200,122,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(len, 0, 9, 0, Math.PI * 2);
  ctx.fill();

  // four-point spark
  ctx.strokeStyle = `rgba(255,250,226,${pulse})`;
  ctx.lineWidth = 0.8;
  const sl = 3 + pulse * 2 + sp * 2;
  ctx.beginPath();
  ctx.moveTo(len - sl, 0); ctx.lineTo(len + sl, 0);
  ctx.moveTo(len, -sl); ctx.lineTo(len, sl);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = `rgba(255,252,236,${0.6 + pulse * 0.4})`;
  ctx.beginPath();
  ctx.arc(len, 0, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* =====================================================================
   COMPANIONS
   ===================================================================== */
function drawOwl(ctx, t, sp) {
  const ox = -19 - Math.sin(t * 0.6) * 2.5;
  const oy = -62 + Math.sin(t * 1.9 + 1) * 3.4;
  const flap = Math.sin(t * 6.5) * (0.55 + sp * 0.45);
  const lift = flap * 5;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, 16);
  g.addColorStop(0, 'rgba(188,222,255,0.2)');
  g.addColorStop(1, 'rgba(188,222,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ox, oy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // far wing
  ctx.fillStyle = '#2A2118';
  ctx.beginPath();
  ctx.moveTo(ox + 3, oy - 1);
  ctx.quadraticCurveTo(ox + 11, oy - 7 - lift, ox + 13, oy + lift * 0.4);
  ctx.quadraticCurveTo(ox + 7, oy + 1.5, ox + 3, oy + 2);
  ctx.closePath();
  ctx.fill();

  // body
  ctx.fillStyle = '#5B4630';
  ctx.beginPath();
  ctx.ellipse(ox, oy, 5.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#CBB48C';
  ctx.beginPath();
  ctx.ellipse(ox + 0.4, oy + 1.2, 3.2, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,66,42,0.6)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(ox - 0.6 + (i % 2) * 1.6, oy + 0.4 + i * 1.5, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // near wing
  ctx.fillStyle = '#3A2C1E';
  ctx.beginPath();
  ctx.moveTo(ox - 3, oy - 1);
  ctx.quadraticCurveTo(ox - 12, oy - 8 - lift, ox - 14, oy + lift * 0.5);
  ctx.quadraticCurveTo(ox - 7, oy + 1.5, ox - 3, oy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(215,190,150,0.35)';
  ctx.lineWidth = 0.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(ox - 4, oy);
    ctx.quadraticCurveTo(ox - 9, oy - 4 - lift * 0.6 + i, ox - 13 + i, oy + lift * 0.4 + i * 0.6);
    ctx.stroke();
  }

  // head + facial disc
  ctx.fillStyle = '#4A3826';
  ctx.beginPath();
  ctx.arc(ox, oy - 5.4, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D8C39C';
  ctx.beginPath();
  ctx.ellipse(ox, oy - 5.2, 3.4, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // tufts
  ctx.fillStyle = '#4A3826';
  [[-3.2, -8.2, -4.8, -11.4, -1.9, -9.2], [3.2, -8.2, 4.8, -11.4, 1.9, -9.2]].forEach(
    ([x1, y1, x2, y2, x3, y3]) => {
      ctx.beginPath();
      ctx.moveTo(ox + x1, oy + y1);
      ctx.lineTo(ox + x2, oy + y2);
      ctx.lineTo(ox + x3, oy + y3);
      ctx.closePath();
      ctx.fill();
    }
  );

  // eyes
  const owlBlink = (t * 1.3) % 6 < 0.12;
  ctx.fillStyle = '#FFE2A6';
  ctx.beginPath();
  ctx.arc(ox - 1.6, oy - 5.4, 1.5, 0, Math.PI * 2);
  ctx.arc(ox + 1.6, oy - 5.4, 1.5, 0, Math.PI * 2);
  ctx.fill();
  if (!owlBlink) {
    ctx.fillStyle = '#0A0805';
    ctx.beginPath();
    ctx.arc(ox - 1.6, oy - 5.4, 0.75, 0, Math.PI * 2);
    ctx.arc(ox + 1.6, oy - 5.4, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // beak + talons
  ctx.fillStyle = '#D08A4E';
  ctx.beginPath();
  ctx.moveTo(ox, oy - 2.6);
  ctx.lineTo(ox + 0.9, oy - 4.2);
  ctx.lineTo(ox - 0.9, oy - 4.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#D08A4E';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(ox - 1.4, oy + 5.6);
  ctx.lineTo(ox - 1.8, oy + 7.2);
  ctx.moveTo(ox + 1.4, oy + 5.6);
  ctx.lineTo(ox + 1.8, oy + 7.2);
  ctx.stroke();
}

function drawCat(ctx, t, ph) {
  const cx = -17;
  const cy = BROOM_Y - 4 + Math.sin(t * 1.4 + ph) * 0.6;

  // tail — curls and flicks
  ctx.strokeStyle = '#8A5A32';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy + 2);
  ctx.quadraticCurveTo(cx - 11, cy + 2 + Math.sin(t * 2.4) * 2, cx - 12, cy - 4 + Math.sin(t * 2.4) * 2);
  ctx.stroke();

  // body
  ctx.fillStyle = '#A8703E';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 5.6, 4, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C79358';
  ctx.beginPath();
  ctx.ellipse(cx + 0.6, cy + 2, 4, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // stripes
  ctx.strokeStyle = 'rgba(90,55,26,0.5)';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 3 + i * 2.4, cy - 2.4);
    ctx.lineTo(cx - 3.6 + i * 2.4, cy - 0.4);
    ctx.stroke();
  }

  // head
  ctx.fillStyle = '#B27A45';
  ctx.beginPath();
  ctx.arc(cx + 4.4, cy - 2.6, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // ears
  ctx.beginPath();
  ctx.moveTo(cx + 2.2, cy - 4.6);
  ctx.lineTo(cx + 1.8, cy - 7.4);
  ctx.lineTo(cx + 4.2, cy - 5.6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + 5.4, cy - 5.6);
  ctx.lineTo(cx + 7, cy - 7.6);
  ctx.lineTo(cx + 7.2, cy - 4.6);
  ctx.closePath();
  ctx.fill();

  // face
  ctx.fillStyle = '#2C6B4A';
  ctx.beginPath();
  ctx.ellipse(cx + 3.4, cy - 3, 0.8, 1, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 6, cy - 3, 0.8, 1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D9846E';
  ctx.beginPath();
  ctx.arc(cx + 4.8, cy - 1.4, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,220,0.6)';
  ctx.lineWidth = 0.35;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + 5.4, cy - 1.4);
    ctx.lineTo(cx + 10, cy - 2.2 + i * 1.4);
    ctx.stroke();
  }
}

function drawRat(ctx, t, ph) {
  const rx = -13;
  const ry = BROOM_Y - 3 + Math.sin(t * 2.1 + ph) * 0.5;

  // tail
  ctx.strokeStyle = '#C9A0A0';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(rx - 3, ry + 1.4);
  ctx.quadraticCurveTo(rx - 8, ry + 3 + Math.sin(t * 3) * 1.2, rx - 11, ry);
  ctx.stroke();

  // body
  ctx.fillStyle = '#8C7A66';
  ctx.beginPath();
  ctx.ellipse(rx, ry, 3.8, 2.8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B5A48C';
  ctx.beginPath();
  ctx.ellipse(rx + 0.4, ry + 0.8, 2.6, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // head
  ctx.fillStyle = '#9A876F';
  ctx.beginPath();
  ctx.ellipse(rx + 3.6, ry - 1, 2.4, 2, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // ear
  ctx.fillStyle = '#C2A8A8';
  ctx.beginPath();
  ctx.arc(rx + 2.6, ry - 2.6, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // eye + nose
  ctx.fillStyle = '#140E08';
  ctx.beginPath();
  ctx.arc(rx + 4.2, ry - 1.3, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D9846E';
  ctx.beginPath();
  ctx.arc(rx + 5.8, ry - 0.2, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,220,0.5)';
  ctx.lineWidth = 0.3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(rx + 6, ry - 0.2);
    ctx.lineTo(rx + 9.5, ry - 1 + i * 1.1);
    ctx.stroke();
  }
}

function drawFloatingBook(ctx, t, ph) {
  const bx = 26 + Math.sin(t * 0.9 + ph) * 2;
  const by = -34 + Math.sin(t * 1.6 + ph) * 2.5;
  const flip = Math.sin(t * 2.6) * 0.35;
  const tilt = -0.2 + Math.sin(t * 1.1) * 0.08;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(tilt);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
  g.addColorStop(0, 'rgba(232,200,122,0.26)');
  g.addColorStop(1, 'rgba(232,200,122,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // cover
  ctx.fillStyle = '#5A2E2E';
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(6, -4);
  ctx.lineTo(6, 4);
  ctx.lineTo(-6, 4);
  ctx.closePath();
  ctx.fill();

  // pages
  ctx.fillStyle = '#F0E4C8';
  ctx.beginPath();
  ctx.moveTo(0, -3.4);
  ctx.quadraticCurveTo(-3, -4.4 - flip * 2, -5.4, -2.8);
  ctx.lineTo(-5.4, 3.2);
  ctx.quadraticCurveTo(-3, 2, 0, 3);
  ctx.quadraticCurveTo(3, 2, 5.4, 3.2);
  ctx.lineTo(5.4, -2.8);
  ctx.quadraticCurveTo(3, -4.4 + flip * 2, 0, -3.4);
  ctx.closePath();
  ctx.fill();

  // spine + text lines
  ctx.strokeStyle = '#7A4A2A';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -3.4);
  ctx.lineTo(0, 3);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,34,0.45)';
  ctx.lineWidth = 0.3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-4.4, -1.4 + i * 1.5);
    ctx.lineTo(-1, -1.4 + i * 1.5);
    ctx.moveTo(1, -1.4 + i * 1.5);
    ctx.lineTo(4.4, -1.4 + i * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}