// ═══════════════════════════════════════════════════════════════════
//  Procedural canvas art — characters, book covers, floor, shadow
//  Pastel school library style
// ═══════════════════════════════════════════════════════════════════

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v) => Math.min(255, Math.max(0, Math.round(v)));
  const r = clamp((n >> 16) + 255 * amt);
  const g = clamp(((n >> 8) & 0xff) + 255 * amt);
  const b = clamp((n & 0xff) + 255 * amt);
  return `rgb(${r},${g},${b})`;
}

// ─── Mascot character (single idle pose, animated in render loop) ──
export function drawCharacter(kind) {
  const W = 132, H = 150;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const skin = '#F7D9BE';
  const outline = '#3A3542';
  const outfit = kind === 'boy' ? '#9DC7C0' : '#F0B8C4';
  const hair = kind === 'boy' ? '#6B5A4E' : '#5C4A3E';

  ctx.save();
  ctx.translate(W / 2, 4);

  // feet
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.ellipse(-20, 138, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(20, 138, 12, 7, 0, 0, Math.PI * 2); ctx.fill();

  // body — soft capsule
  ctx.fillStyle = outfit;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  roundRectPath(ctx, -34, 78, 68, 62, 30); ctx.fill(); ctx.stroke();

  // arms
  ctx.fillStyle = outfit;
  ctx.beginPath(); ctx.ellipse(-38, 104, 12, 17, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(38, 104, 12, 17, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // head
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, 44, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // hair
  ctx.fillStyle = hair;
  if (kind === 'boy') {
    ctx.beginPath();
    ctx.arc(0, 24, 42, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(34, 30);
    ctx.quadraticCurveTo(0, 8, -34, 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 22, 43, Math.PI * 0.98, Math.PI * 2.02);
    ctx.lineTo(36, 38);
    ctx.quadraticCurveTo(0, 10, -36, 38);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // pigtail buns
    ctx.beginPath(); ctx.arc(-40, 30, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(40, 30, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // face
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-14, 48, 6.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, 48, 6.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-12, 46, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(16, 46, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 56, 10, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  ctx.restore();
  return c;
}

// ─── Book cover card ─────────────────────────────────────────────
export function drawBookCover(subject) {
  const W = 340, H = 460;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // subject.color may be hex string or 0xRRGGBB number
  let hex;
  if (typeof subject.color === 'string') {
    hex = subject.color.startsWith('#') ? subject.color : `#${subject.color}`;
  } else if (typeof subject.color === 'number') {
    hex = '#' + subject.color.toString(16).padStart(6, '0');
  } else {
    hex = '#9DB4E8';
  }

  ctx.clearRect(0, 0, W, H);

  // Rounded card
  roundRectPath(ctx, 6, 6, W - 12, H - 12, 34);
  ctx.fillStyle = hex;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = shade(hex, -0.18);
  ctx.stroke();

  // Circle mark (soft white on darker circle)
  ctx.fillStyle = shade(hex, 0.22);
  ctx.beginPath(); ctx.arc(W / 2, 165, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(W / 2, 165, 30, 0, Math.PI * 2); ctx.fill();

  // Arabic title (RTL)
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3A3542';
  ctx.font = '700 27px Tajawal, sans-serif';
  const ar = subject.title_ar || subject.ar || '';
  ctx.fillText(ar, W / 2, 280);

  // English title
  ctx.direction = 'ltr';
  ctx.font = '700 25px Quicksand, sans-serif';
  ctx.fillStyle = shade(hex, -0.42);
  const en = subject.title_en || subject.en || '';
  ctx.fillText(en, W / 2, 322);

  return c;
}

// ─── Radial shadow under player ──────────────────────────────────
export function drawShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0, 'rgba(58,53,66,0.22)');
  g.addColorStop(1, 'rgba(58,53,66,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

// ─── Checkered floor tile ────────────────────────────────────────
export function drawFloorTile() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F0EDF7';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#E6E9F4';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillRect(64, 64, 64, 64);
  return c;
}
