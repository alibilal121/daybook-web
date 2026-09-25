// engine/weather.js — one of four morning moods, picked once per load.
//
//   clear  (60%) — nothing drawn, current look preserved
//   leaves (25%) — slow drifting leaf sprites
//   mist   (10%) — soft horizontal haze bands
//   rain   ( 5%) — short diagonal streaks + cool tint
//
// All weather is drawn AFTER the character and birds, so it reads as
// something in front of the world, not behind it.

const TYPES  = ['clear','mist','rain'];
const WEIGHT = [0.85, 0.10, 0.05];

export function pickWeather() {
  const r = Math.random();
  let acc = 0;
  for (let i = 0; i < TYPES.length; i++) {
    acc += WEIGHT[i];
    if (r < acc) return TYPES[i];
  }
  return 'clear';
}

/* deterministic small PRNG so particles don't jitter when the loop restarts */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let RAIN   = null;

function initRain() {
  if (RAIN) return RAIN;
  const rng = mulberry32(0x517A1F);
  RAIN = [];
  for (let i = 0; i < 70; i++) {
    RAIN.push({
      x: rng(),
      y: rng(),
      vy: 700 + rng() * 400,
      vx: -70 - rng() * 40,
      len: 10 + rng() * 14,
      alpha: 0.35 + rng() * 0.35,
      thick: 0.8 + rng() * 0.6,
    });
  }
  return RAIN;
}

/* ---------------------------------------------------------------- */
export function drawWeather(ctx, w, h, t, weather) {
  if (!weather || weather === 'clear') return;

  if (weather === 'mist')    return drawMist(ctx, w, h, t);
  if (weather === 'rain')    return drawRain(ctx, w, h, t);
}

/* ---- mist ------------------------------------------------------- */
function drawMist(ctx, w, h, t) {
  ctx.save();
  const bands = [
    { y: h * 0.36, height: h * 0.20, speed:  6, alpha: 0.14 },
    { y: h * 0.58, height: h * 0.24, speed: -9, alpha: 0.10 },
  ];
  for (const b of bands) {
    const off = (t * b.speed) % (w * 1.6);
    const g = ctx.createLinearGradient(0, b.y - b.height / 2, 0, b.y + b.height / 2);
    g.addColorStop(0,    'rgba(255,236,200,0)');
    g.addColorStop(0.5,  `rgba(255,236,200,${b.alpha})`);
    g.addColorStop(1,    'rgba(255,236,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-off - w * 0.3, b.y - b.height / 2, w * 1.6, b.height);
  }
  // subtle warm tint across the whole view
  ctx.fillStyle = 'rgba(248,226,190,0.05)';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ---- rain ------------------------------------------------------- */
function drawRain(ctx, w, h, t) {
  const list = initRain();
  // cool tint first, so the streaks sit on top of it
  ctx.save();
  ctx.fillStyle = 'rgba(120,140,170,0.06)';
  ctx.fillRect(0, 0, w, h);

  ctx.lineCap = 'round';
  for (const r of list) {
    const y = (r.y * h + t * r.vy) % (h + 60) - 30;
    const x = (r.x * w + t * r.vx) % (w + 60) - 30;
    // angle the streak along the velocity vector
    const dx = r.vx / Math.abs(r.vy) * r.len;
    const dy = r.len;
    ctx.strokeStyle = `rgba(200,220,240,${r.alpha})`;
    ctx.lineWidth = r.thick;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
  ctx.restore();
}

export default { pickWeather, drawWeather };
