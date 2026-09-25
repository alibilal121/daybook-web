// src/pages/adventure/AdventureWorld.jsx
// Celestial Archive — orchestration only. Rendering lives in engine/*.

import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  API, DRIFT_ACCEL, DRIFT_DAMP, MAX_SPEED, REACH, PAL,
  authHeaders, clamp, lerp, hexToRgb, rgba, rgb,
  buildWorld, drawSpirit, drawGrimoire, drawOrnamentFrame, roundRectPath,
  Audio,
} from './engine/index.js';

export default function AdventureWorld() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const bookPanelRef = useRef(null);
  const interactBtnRef = useRef(null);
  const detailsBtnRef = useRef(null);
  const pageTurnRef = useRef(null);
  const joystickRef = useRef(null);
  const joystickKnobRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [needsEnrollment, setNeedsEnrollment] = useState(false);
  const [needsAvatar, setNeedsAvatar] = useState(false);
  const [avatarBases, setAvatarBases] = useState([]);
  const [bookInfo, setBookInfo] = useState({ en: '', ar: '', locked: false });
  const [soundOn, setSoundOn] = useState(true);
  const [hudStats, setHudStats] = useState({ xp: 0, gems: 0, steps: 0, unlocked: 0, total: 0 });
  const [questCount, setQuestCount] = useState(0);
  const [bagCount, setBagCount] = useState(0);

  const stateRef = useRef({
    locations: null, progress: null, avatar: null,
    engine: null, nearBook: null, opening: null
  });

  /* ---------- fetch ---------- */
  const fetchAll = useCallback(async () => {
    setLoading(true); setError(null);
    setNeedsEnrollment(false); setNeedsAvatar(false);
    try {
      const headers = authHeaders();
      const [locRes, progRes, avRes, qRes, iRes] = await Promise.all([
        fetch(`${API}/adventure/locations`, { headers }),
        fetch(`${API}/adventure/progress`, { headers }).catch(() => ({ ok: false })),
        fetch(`${API}/adventure/avatars/me`, { headers }).catch(() => ({ ok: false })),
        fetch(`${API}/adventure/quests`, { headers }).catch(() => ({ ok: false })),
        fetch(`${API}/adventure/inventory`, { headers }).catch(() => ({ ok: false })),
      ]);

      if (locRes.status === 403) {
        const body = await locRes.json().catch(() => ({}));
        if (body.needs_enrollment) { setNeedsEnrollment(true); return; }
      }
      if (!locRes.ok) throw new Error(`Locations: ${locRes.status}`);

      const locations = await locRes.json();
      const progress = progRes.ok ? await progRes.json() : { current_location_id: null, steps_within_segment: 0, unlocked_location_ids: [] };
      const avatar = avRes.ok ? await avRes.json() : null;
      const quests = qRes.ok ? await qRes.json() : [];
      const inv = iRes.ok ? await iRes.json() : [];

      stateRef.current.locations = locations;
      stateRef.current.progress = progress;
      stateRef.current.avatar = avatar;

      const unlocked = (progress?.unlocked_location_ids || []).length || 0;
      setHudStats({
        xp: avatar?.xp ?? 0,
        gems: avatar?.gems ?? 0,
        steps: progress?.steps_within_segment ?? 0,
        unlocked,
        total: locations.length,
      });
      setQuestCount(Array.isArray(quests) ? quests.filter(q => !q.claimed).length : 0);
      setBagCount(Array.isArray(inv) ? inv.reduce((a, b) => a + (b.quantity || 1), 0) : 0);

      if (!avatar || !avatar.base_code) {
        const basesRes = await fetch(`${API}/adventure/avatars/bases`, { headers });
        const bases = basesRes.ok ? await basesRes.json() : [
          { id: 'base-boy', code: 'boy', title_en: 'Boy', title_ar: 'ولد' },
          { id: 'base-girl', code: 'girl', title_en: 'Girl', title_ar: 'بنت' }
        ];
        setAvatarBases(bases);
        setNeedsAvatar(true);
        return;
      }
      setLoading(false);
    } catch (e) {
      console.error('[Adventure]', e);
      setError(e.message || 'Failed to load');
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  /* ---------- avatar pick ---------- */
  const selectAvatar = useCallback(async (code, id) => {
    Audio.init(); Audio.select();
    try {
      await fetch(`${API}/adventure/avatars/select`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ base_id: id || code, base_code: code })
      });
      stateRef.current.avatar = { ...(stateRef.current.avatar || {}), base_code: code };
      setNeedsAvatar(false);
      setLoading(false);
    } catch (e) { setError('Could not save your choice.'); }
  }, []);

  /* ---------- engine boot ---------- */
  useEffect(() => {
    if (loading || error || needsEnrollment || needsAvatar) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const locations = stateRef.current.locations;
    const progress = stateRef.current.progress;
    const avatar = stateRef.current.avatar;
    if (!locations || !locations.length) return;

    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1;
    const world = buildWorld(locations, progress);

    const baseStyle = {
      code: avatar.base_code || 'boy',
      skin: avatar.base_code === 'girl' ? '#F4CBA4' : '#EFC098',
    };
    const HAIR = {
      'cos-hair-1': { color: '#2B1E17' }, 'cos-hair-2': { color: '#3B2418' },
      'cos-hair-3': { color: '#5C3A22' }, 'cos-hair-4': { color: '#2A1810' },
      'cos-hair-5': { color: '#6B3B22' }, 'cos-hair-6': { color: '#8B2E2E' },
    };
    const TOP = {
      'cos-top-1': { cloakA: '#4A7AB5', cloakB: '#2E4E7E' },
      'cos-top-2': { cloakA: '#8B4A8B', cloakB: '#5C2E5C' },
      'cos-top-3': { cloakA: '#C4765A', cloakB: '#7A3A22' },
    };
    const hairStyle = HAIR[avatar.equipped_hair_id] || null;
    const topStyle = TOP[avatar.equipped_top_id] || null;

    const player = {
      x: world.books[0].x - 380,
      y: world.books[0].y + 40,
      vx: 0, vy: 0, phase: 0,
    };
    const cam = { x: player.x, y: player.y };

    let t = 0, last = performance.now(), raf = 0, running = false;
    let nearBook = null;
    let opening = null;
    let transitionDone = false;

    const keys = new Set();
    const trail = [];
    let trailTimer = 0;
    const particles = [];

    let joyActive = false, joyId = -1;
    let joyOrigin = { x: 0, y: 0 }, joyVec = { x: 0, y: 0 };
    let driftTarget = null;

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const onResize = () => resize();
    window.addEventListener('resize', onResize);
    resize();

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'enter', 'e'].includes(k)) e.preventDefault();
      keys.add(k);
      if ((k === ' ' || k === 'enter' || k === 'e') && nearBook && !nearBook.locked && !opening) triggerOpen(nearBook);
    }
    function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function canvasPos(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    function onPointerDown(e) {
      Audio.init();
      const p = canvasPos(e);
      if (e.pointerType === 'touch') {
        if (p.x < w * 0.45) {
          joyActive = true; joyId = e.pointerId; joyOrigin = p; joyVec = { x: 0, y: 0 };
          if (joystickRef.current) {
            joystickRef.current.style.left = p.x + 'px';
            joystickRef.current.style.top = p.y + 'px';
            joystickRef.current.classList.add('active');
          }
          canvas.setPointerCapture(e.pointerId);
        } else {
          const hit = hitBook(p.x, p.y);
          if (hit && hit.hot && !hit.locked) { triggerOpen(hit); return; }
          driftTarget = screenToWorld(p.x, p.y);
        }
      } else {
        const hit = hitBook(p.x, p.y);
        if (hit && hit.hot) {
          if (e.button === 2 && !hit.locked) { navigate(`/adventure/location/${hit.loc.id}`); return; }
          if (!hit.locked) { triggerOpen(hit); return; }
        }
        driftTarget = screenToWorld(p.x, p.y);
      }
    }
    function onPointerMove(e) {
      if (joyActive && e.pointerId === joyId) {
        const p = canvasPos(e);
        const dx = p.x - joyOrigin.x, dy = p.y - joyOrigin.y;
        const max = 55, mag = Math.hypot(dx, dy);
        const k = mag > max ? max / mag : 1;
        const kx = dx * k, ky = dy * k;
        joyVec.x = kx / max; joyVec.y = ky / max;
        if (joystickKnobRef.current) {
          joystickKnobRef.current.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
        }
      }
    }
    function onPointerUp(e) {
      if (e.pointerId === joyId) {
        joyActive = false; joyId = -1; joyVec = { x: 0, y: 0 };
        if (joystickRef.current) joystickRef.current.classList.remove('active');
        if (joystickKnobRef.current) joystickKnobRef.current.style.transform = 'translate(-50%, -50%)';
      }
    }
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    function screenToWorld(sx, sy) {
      return {
        x: clamp(sx - w * 0.5 + cam.x, 60, world.width - 60),
        y: clamp(sy - h * 0.5 + cam.y, -1000, 1000),
      };
    }
    function hitBook(sx, sy) {
      for (const b of world.books) {
        const d = Math.hypot(sx - b.sx, sy - b.sy);
        if (d < 120 * b.sscale) return b;
      }
      return null;
    }

    function triggerOpen(book) {
      if (opening || book.locked) return;
      opening = { book, t: 0 };
      Audio.open();
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 240;
        particles.push({
          x: book.x, y: book.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 1.1 + Math.random() * 0.8, maxLife: 1.1 + Math.random() * 0.8,
          color: book.accent, size: 1.6 + Math.random() * 3.4,
        });
      }
    }

    function update(dt) {
      if (opening) {
        opening.t += dt;
        const p = Math.min(1, opening.t / 1.05);
        const e = 1 - Math.pow(1 - p, 3);
        const b = opening.book;
        cam.x = lerp(cam.x, b.x, Math.min(1, dt * 5.5));
        cam.y = lerp(cam.y, b.y, Math.min(1, dt * 5.5));
        b.glow = 1 + e * 1.6;
        if (p >= 1 && !transitionDone) {
          transitionDone = true;
          if (pageTurnRef.current) pageTurnRef.current.classList.add('active');
          setTimeout(() => {
            const loc = b.loc;
            navigate(`/school/subjects/${loc.grade_id}/${loc.subject_id}`);
          }, 720);
        }
        t += dt;
        return;
      }

      let ix = 0, iy = 0;
      if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
      if (keys.has('d') || keys.has('arrowright')) ix += 1;
      if (keys.has('w') || keys.has('arrowup')) iy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) iy += 1;
      if (joyActive && (Math.abs(joyVec.x) > 0.12 || Math.abs(joyVec.y) > 0.12)) {
        ix = joyVec.x; iy = joyVec.y; driftTarget = null;
      }
      if (ix === 0 && iy === 0 && driftTarget) {
        const dx = driftTarget.x - player.x;
        const dy = driftTarget.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d < 22) driftTarget = null;
        else { ix = dx / d; iy = dy / d; }
      }
      const mag = Math.hypot(ix, iy);
      let tx = 0, ty = 0;
      if (mag > 0.08) { const m = Math.min(1, mag); tx = (ix / mag) * m; ty = (iy / mag) * m; }

      player.vx += tx * DRIFT_ACCEL * dt;
      player.vy += ty * DRIFT_ACCEL * dt;
      const damp = Math.exp(-DRIFT_DAMP * dt);
      player.vx *= damp;
      player.vy *= damp;
      const sp = Math.hypot(player.vx, player.vy);
      if (sp > MAX_SPEED) {
        player.vx = (player.vx / sp) * MAX_SPEED;
        player.vy = (player.vy / sp) * MAX_SPEED;
      }
      player.x = clamp(player.x + player.vx * dt, 60, world.width - 60);
      player.y = clamp(player.y + player.vy * dt, -900, 900);

      const speed01 = Math.min(1, Math.hypot(player.vx, player.vy) / MAX_SPEED);
      player.phase += dt * (1 + speed01 * 1.5);

      // NEW: motion whoosh tracks speed
      Audio.setMotion(speed01);

      const tx_cam = player.x + player.vx * 0.22;
      const ty_cam = player.y + player.vy * 0.22;
      const cl = Math.min(1, dt * 3.4);
      cam.x = lerp(cam.x, tx_cam, cl);
      cam.y = lerp(cam.y, ty_cam, cl);

      trailTimer += dt;
      if (trailTimer > 0.028) {
        trailTimer = 0;
        trail.unshift({ x: player.x, y: player.y });
        if (trail.length > 22) trail.pop();
      }
      for (let i = 0; i < trail.length; i++) {
        const p = trail[i];
        p.x -= player.vx * dt * 0.06 * (1 - i / trail.length);
        p.y -= player.vy * dt * 0.06 * (1 - i / trail.length);
      }

      let best = null, bestD = Infinity;
      for (const b of world.books) {
        const d = Math.hypot(b.x - player.x, b.y - player.y);
        const near = d < REACH;
        const wasHot = b.hot;
        b.hot = near;
        b.glow = lerp(b.glow, near ? 1 : 0, Math.min(1, dt * 6));
        if (near && d < bestD) { bestD = d; best = b; }
        if (near && !wasHot && !b.locked) Audio.hover();
      }
      if (best !== nearBook) {
        nearBook = best;
        stateRef.current.nearBook = best;
        if (best) {
          setBookInfo({
            en: best.loc.title_en || '',
            ar: best.loc.title_ar || '',
            locked: best.locked,
          });
          if (bookPanelRef.current) bookPanelRef.current.classList.add('visible');
          if (interactBtnRef.current) interactBtnRef.current.classList.add('show');
          if (detailsBtnRef.current) detailsBtnRef.current.classList.add('show');
        } else {
          if (bookPanelRef.current) bookPanelRef.current.classList.remove('visible');
          if (interactBtnRef.current) interactBtnRef.current.classList.remove('show');
          if (detailsBtnRef.current) detailsBtnRef.current.classList.remove('show');
        }
      }

      // NEW: proximity hum tracks nearest book glow
      Audio.setProximity(best ? best.glow : 0);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 0.94; p.vy *= 0.94;
      }

      t += dt;
    }

    function render() {
      const camSX = w * 0.5 - cam.x;
      const camSY = h * 0.5 - cam.y;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0.0, PAL.sky0);
      sky.addColorStop(0.35, PAL.sky1);
      sky.addColorStop(0.7, PAL.sky2);
      sky.addColorStop(1.0, PAL.sky3);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const n of world.nebula) {
        const px = camSX + (n.x - cam.x) * 0.35 + cam.x;
        const py = camSY + (n.y - cam.y) * 0.35 + cam.y;
        const g = ctx.createRadialGradient(px, py, 0, px, py, n.r);
        g.addColorStop(0, n.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, n.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      drawStarLayer(ctx, world.starsFar, cam, w, h, 0.55, 0.45, t);
      drawStarLayer(ctx, world.starsMid, cam, w, h, 0.8, 0.7, t);

      ctx.save();
      ctx.strokeStyle = PAL.goldDim;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      for (let i = 0; i < world.books.length - 1; i++) {
        const a = world.books[i], b = world.books[i + 1];
        if (!a.locked && !b.locked) {
          const ax = camSX + a.x, ay = camSY + a.y;
          const bx = camSX + b.x, by = camSY + b.y;
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      for (const b of world.books) {
        const sx = camSX + b.x;
        const sy = camSY + b.y;
        if (sx < -300 || sx > w + 300) continue;
        b.sx = sx; b.sy = sy;
        b.sscale = 1;
        const bob = Math.sin(t * 1.4 + b.bob) * 8;
        const hot = b.glow;
        ctx.save();
        ctx.translate(sx, sy + bob);
        const scale = 1 + hot * 0.08;
        ctx.scale(scale, scale);
        const p = b.current ? (progress?.steps_within_segment || 0) / 3
          : (b.locked ? 0 : 0);
        drawGrimoire(ctx, 130, 200, b.loc, t, hot > 0.35, b.accent, b.locked, b.current, p);
        ctx.restore();

        ctx.save();
        ctx.font = `600 11px "Cairo","Tajawal","Noto Naskh Arabic",system-ui,sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.direction = 'rtl';
        const title = b.loc.title_ar || b.loc.title_en || '';
        const textWidth = ctx.measureText(title).width + 26;
        const ly = sy + bob + 96;
        ctx.globalAlpha = b.locked ? 0.4 : 0.85;
        ctx.fillStyle = 'rgba(8,8,24,0.55)';
        ctx.beginPath();
        roundRectPath(ctx, sx - textWidth / 2, ly - 12, textWidth, 24, 12);
        ctx.fill();
        ctx.strokeStyle = PAL.goldDim;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = PAL.parchment;
        ctx.fillText(title, sx, ly);
        ctx.restore();

        if (hot > 0.55 && !b.locked) {
          ctx.save();
          ctx.globalAlpha = (hot - 0.55) * 2.2;
          const py = sy + bob - 130 - Math.sin(t * 3) * 4;
          ctx.font = `700 11px "Inter", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const txt = 'ENTER';
          const tw = ctx.measureText(txt).width;
          ctx.fillStyle = PAL.gold;
          ctx.beginPath();
          roundRectPath(ctx, sx - tw / 2 - 12, py - 11, tw + 24, 22, 11);
          ctx.fill();
          ctx.fillStyle = PAL.ink;
          ctx.fillText(txt, sx, py);
          ctx.restore();
        }
      }

      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        const a = (1 - i / trail.length);
        ctx.globalAlpha = a * 0.7;
        const c = ctx.createRadialGradient(camSX + p.x, camSY + p.y, 0, camSX + p.x, camSY + p.y, 16 * a + 4);
        c.addColorStop(0, rgba({ r: 232, g: 200, b: 122 }, 0.85));
        c.addColorStop(1, rgba({ r: 232, g: 200, b: 122 }, 0));
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(camSX + p.x, camSY + p.y, 16 * a + 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const p of particles) {
        const a = p.life / p.maxLife;
        ctx.globalAlpha = a;
        ctx.fillStyle = rgb(p.color);
        ctx.beginPath();
        ctx.arc(camSX + p.x, camSY + p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      drawSpirit(ctx, camSX + player.x, camSY + player.y, t, player.phase,
        Math.min(1, Math.hypot(player.vx, player.vy) / MAX_SPEED),
        trail.map(p => ({ x: camSX + p.x, y: camSY + p.y })),
        baseStyle, hairStyle, topStyle);

      drawStarLayer(ctx, world.starsNear, cam, w, h, 1.15, 1.0, t);

      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(2,3,12,0.72)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      drawOrnamentFrame(ctx, w, h, t);

      if (opening) {
        const p = Math.min(1, opening.t / 1.05);
        ctx.fillStyle = `rgba(240,228,200,${p * p * 0.7})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    function drawStarLayer(ctx, stars, cam, w, h, parallax, alphaMul, t) {
      const camSX = w * 0.5 - cam.x * parallax;
      const camSY = h * 0.5 - cam.y * parallax;
      ctx.save();
      for (const s of stars) {
        const px = camSX + s.x;
        const py = camSY + s.y;
        if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * 1.6 + s.tw);
        ctx.globalAlpha = alphaMul * (0.35 + 0.65 * tw);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(px, py, s.r, 0, Math.PI * 2); ctx.fill();
        if (s.r > 1.4) {
          ctx.globalAlpha *= 0.35;
          ctx.beginPath();
          ctx.moveTo(px - 3, py); ctx.lineTo(px + 3, py);
          ctx.moveTo(px, py - 3); ctx.lineTo(px, py + 3);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function loop(now) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      update(dt);
      render();
    }

    stateRef.current.engine = {
      start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
      stop() { running = false; cancelAnimationFrame(raf); },
    };
    stateRef.current.engine.start();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    };
  }, [loading, error, needsEnrollment, needsAvatar, navigate]);

  const handleInteract = useCallback(() => {
    const near = stateRef.current.nearBook;
    if (near && !near.locked) window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
  }, []);
  const handleDetails = useCallback(() => {
    const near = stateRef.current.nearBook;
    if (near) navigate(`/adventure/location/${near.loc.id}`);
  }, [navigate]);
  const toggleSound = useCallback(() => {
    Audio.init();
    const next = !soundOn;
    setSoundOn(next);
    Audio.setEnabled(next);
  }, [soundOn]);

  useEffect(() => { if (needsEnrollment) navigate('/school'); }, [needsEnrollment, navigate]);

  const playable = !loading && !error && !needsAvatar && !needsEnrollment;

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', background: PAL.sky0 }}>
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none', cursor: 'crosshair' }} />

      {playable && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
          <div style={{ position: 'absolute', top: 44, left: 46, display: 'flex', gap: 18, pointerEvents: 'auto', alignItems: 'baseline' }}>
            <InkStat label="XP" value={hudStats.xp} />
            <InkDot />
            <InkStat label="Gems" value={hudStats.gems} />
            <InkDot />
            <InkStat label="Steps" value={`${hudStats.steps}/3`} />
            <InkDot />
            <InkStat label="Atlas" value={`${hudStats.unlocked}/${hudStats.total}`} />
          </div>

          <div style={{ position: 'absolute', top: 40, right: 42, display: 'flex', gap: 12, pointerEvents: 'auto' }}>
            <Medallion onClick={toggleSound} title="Sound">{soundOn ? '♪' : '✕'}</Medallion>
            <Medallion onClick={() => navigate('/school')} title="Back">{'‹'}</Medallion>
          </div>

          <div style={{ position: 'absolute', right: 40, top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: 14, pointerEvents: 'auto' }}>
            <Medallion icon big label="Passport" ar="الجواز" onClick={() => navigate('/adventure/passport')}>🗺</Medallion>
            <Medallion icon big label="Quests" ar="المهام" badge={questCount} onClick={() => navigate('/adventure/quests')}>📜</Medallion>
            <Medallion icon big label="Bag" ar="الحقيبة" badge={bagCount} onClick={() => navigate('/adventure/inventory')}>🎒</Medallion>
            <Medallion icon big label="Customize" ar="تخصيص" onClick={() => navigate('/adventure/avatar')}>🎨</Medallion>
          </div>

          <div ref={bookPanelRef} style={{
            position: 'absolute', bottom: 96, left: '50%',
            transform: 'translateX(-50%) translateY(16px)',
            opacity: 0,
            transition: 'all 0.42s cubic-bezier(0.16, 1, 0.3, 1)',
            minWidth: 340, maxWidth: 'calc(100vw - 120px)',
            padding: '22px 34px 20px',
            textAlign: 'center',
            pointerEvents: 'auto',
            background: 'linear-gradient(180deg, rgba(20,16,42,0.92), rgba(10,8,26,0.96))',
            border: '1px solid rgba(232,200,122,0.35)',
            borderRadius: 6,
            boxShadow: '0 24px 80px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.05)',
          }}>
            <div style={{ fontFamily: '"Inter", system-ui, sans-serif', fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', color: PAL.gold, opacity: 0.75 }}>{bookInfo.en}</div>
            <div style={{ marginTop: 6, fontFamily: '"Cairo","Tajawal",system-ui,sans-serif', fontSize: 26, fontWeight: 700, color: PAL.parchment, direction: 'rtl' }}>{bookInfo.ar}</div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(232,200,122,0.18)' }}>
              {bookInfo.locked ? (
                <div style={{ fontFamily: '"Inter",system-ui,sans-serif', fontSize: 11.5, color: 'rgba(232,200,122,0.55)', letterSpacing: 0.6 }}>
                  🔒 &nbsp;Unlock by completing previous locations &nbsp;·&nbsp; <span style={{ direction: 'rtl' }}>أكمل المواقع السابقة</span>
                </div>
              ) : (
                <>
                  <span style={{ fontFamily: '"Inter",system-ui,sans-serif', fontSize: 11.5, color: PAL.parchmentDim, letterSpacing: 0.4 }}>
                    Press&nbsp;<kbd style={kbd}>SPACE</kbd>&nbsp;to enter
                  </span>
                  <span style={{ color: 'rgba(232,200,122,0.3)' }}>·</span>
                  <button
                    ref={detailsBtnRef}
                    onClick={handleDetails}
                    style={{ ...kbd, cursor: 'pointer', opacity: 0, transition: 'opacity 0.2s' }}
                  >Details</button>
                </>
              )}
            </div>
          </div>

          <div ref={joystickRef} style={{
            position: 'absolute', zIndex: 20, width: 130, height: 130, borderRadius: '50%',
            border: '1px solid rgba(232,200,122,0.35)',
            background: 'radial-gradient(circle at 50% 50%, rgba(232,200,122,0.08), rgba(12,10,30,0.4))',
            pointerEvents: 'none', opacity: 0, transition: 'opacity 0.2s',
            transform: 'translate(-50%,-50%)',
            boxShadow: '0 0 30px rgba(232,200,122,0.12)',
          }}>
            <div ref={joystickKnobRef} style={{
              position: 'absolute', top: '50%', left: '50%', width: 46, height: 46,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 30%, #F5DCA0, #B8935A)',
              transform: 'translate(-50%,-50%)',
              boxShadow: '0 4px 24px rgba(232,200,122,0.55)',
            }} />
          </div>

          <button ref={interactBtnRef} onClick={handleInteract} style={{
            position: 'absolute', right: 40, bottom: 120, zIndex: 20,
            width: 78, height: 78, borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 30%, #F5DCA0, #C4765A)',
            border: '1.5px solid rgba(255,240,210,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#1a1208', fontFamily: '"Inter",system-ui,sans-serif', fontSize: 10, fontWeight: 800, letterSpacing: 1.4,
            opacity: 0, pointerEvents: 'none', transition: 'all 0.3s',
            boxShadow: '0 8px 40px rgba(232,200,122,0.5), 0 0 0 6px rgba(232,200,122,0.08)',
          }}>ENTER</button>
        </div>
      )}

      {loading && (
        <Overlay>
          <RuneOrnament />
          <h1 style={h1style}>Opening the Atlas</h1>
          <h2 style={h2style}>جارٍ فتح الأطلس</h2>
        </Overlay>
      )}

      {error && !loading && (
        <Overlay>
          <div style={{
            background: 'linear-gradient(180deg, rgba(20,16,42,0.92), rgba(10,8,26,0.96))',
            border: '1px solid rgba(232,200,122,0.35)',
            borderRadius: 6, padding: '40px 44px',
            maxWidth: 460, boxShadow: '0 30px 80px rgba(0,0,0,0.7)'
          }}>
            <h1 style={{ ...h1style, color: '#E8A0A0' }}>The Atlas is Silent</h1>
            <h2 style={h2style}>الأطلس صامت</h2>
            <p style={{ color: PAL.parchmentDim, fontSize: 14, lineHeight: 1.8, margin: '18px 0 26px', fontFamily: '"Inter",system-ui,sans-serif' }}>{error}</p>
            <button onClick={fetchAll} style={cta}>Try Again · حاول مجدداً</button>
          </div>
        </Overlay>
      )}

      {needsAvatar && !loading && !error && (
        <Overlay>
          <h1 style={h1style}>Choose Your Spirit</h1>
          <h2 style={h2style}>اختر روحك</h2>
          <div style={{ display: 'flex', gap: 56, justifyContent: 'center', flexWrap: 'wrap', marginTop: 44 }}>
            {avatarBases.map(base => (
              <AvatarCard key={base.code} base={base} onPick={() => selectAvatar(base.code, base.id)} />
            ))}
          </div>
        </Overlay>
      )}

      <div ref={pageTurnRef} style={{
        position: 'absolute', inset: 0, zIndex: 100, pointerEvents: 'none',
        perspective: 1600, opacity: 0, transition: 'opacity 0.1s'
      }}>
        <div style={{ position: 'absolute', top: 0, height: '100%', width: '50%', left: 0,
          background: 'linear-gradient(to right, #F5E6C8, #E8D5A8)',
          transformOrigin: 'left center', boxShadow: 'inset 0 0 80px rgba(120,80,30,0.15)' }} />
        <div style={{ position: 'absolute', top: 0, height: '100%', width: '50%', left: '50%',
          background: 'linear-gradient(to left, #F5E6C8, #E8D5A8)',
          transformOrigin: 'right center', boxShadow: 'inset 0 0 80px rgba(120,80,30,0.15)' }} />
      </div>
    </div>
  );
}

/* ---------- presentational subcomponents ---------- */
const h1style = { fontFamily: '"Cormorant Garamond","Playfair Display",Georgia,serif', fontSize: 42, color: '#F5DCA0', fontWeight: 600, letterSpacing: 2, marginBottom: 6, textShadow: '0 0 60px rgba(232,200,122,0.35)' };
const h2style = { fontFamily: '"Cairo","Tajawal",system-ui,sans-serif', fontSize: 18, color: 'rgba(240,228,200,0.55)', fontWeight: 400, direction: 'rtl' };
const kbd = { background: 'rgba(232,200,122,0.12)', border: '1px solid rgba(232,200,122,0.4)', borderRadius: 4, padding: '2px 8px', fontSize: 10.5, color: '#F5DCA0', fontFamily: '"Inter",system-ui,sans-serif', letterSpacing: 0.8, fontWeight: 600 };
const cta = { background: 'linear-gradient(135deg,#E8A05C,#C4765A)', border: 'none', borderRadius: 40, padding: '14px 40px', color: '#1a1208', fontSize: 15, fontWeight: 700, cursor: 'pointer', boxShadow: '0 8px 32px rgba(232,160,92,0.35)', fontFamily: 'inherit' };

function Overlay({ children }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 50% 40%, rgba(26,10,58,0.92), rgba(5,7,26,0.98))',
      textAlign: 'center', padding: 40
    }}>{children}</div>
  );
}
function InkStat({ label, value }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      <span style={{ fontFamily: '"Inter",system-ui,sans-serif', fontSize: 9.5, letterSpacing: 1.8, textTransform: 'uppercase', color: 'rgba(232,200,122,0.55)' }}>{label}</span>
      <span style={{ fontFamily: '"Cormorant Garamond",Georgia,serif', fontSize: 20, color: '#F0E4C8', fontWeight: 600, marginTop: -2 }}>{value}</span>
    </div>
  );
}
function InkDot() {
  return <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(232,200,122,0.5)', marginBottom: 6 }} />;
}
function Medallion({ children, onClick, title, label, ar, badge, icon, big }) {
  return (
    <button
      onClick={onClick}
      title={label ? `${label} · ${ar}` : title}
      style={{
        position: 'relative',
        width: big ? 50 : 40, height: big ? 50 : 40,
        borderRadius: '50%',
        background: 'radial-gradient(circle at 30% 25%, rgba(232,200,122,0.18), rgba(10,8,26,0.85))',
        border: '1px solid rgba(232,200,122,0.42)',
        color: '#F0E4C8',
        fontSize: big ? 20 : 15,
        cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.2s',
        boxShadow: '0 0 0 3px rgba(232,200,122,0.06), inset 0 0 12px rgba(232,200,122,0.06)',
        fontFamily: '"Cormorant Garamond",Georgia,serif'
      }}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 0 0 4px rgba(232,200,122,0.15), inset 0 0 20px rgba(232,200,122,0.18)'; e.currentTarget.style.borderColor = 'rgba(232,200,122,0.75)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 0 0 3px rgba(232,200,122,0.06), inset 0 0 12px rgba(232,200,122,0.06)'; e.currentTarget.style.borderColor = 'rgba(232,200,122,0.42)'; }}
    >
      {children}
      {badge > 0 && (
        <span style={{
          position: 'absolute', top: -4, right: -4,
          background: '#F5DCA0', color: '#0A0820',
          fontSize: 10, fontWeight: 800, borderRadius: 10,
          minWidth: 18, height: 18, padding: '0 5px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: '2px solid #05071A',
          fontFamily: '"Inter",system-ui,sans-serif'
        }}>{badge}</span>
      )}
    </button>
  );
}
function RuneOrnament() {
  const ref = useRef(null);
  useEffect(() => {
    const cvs = ref.current; if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let raf, t = 0;
    function draw() {
      t += 0.016;
      const W = 140, H = 140;
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2;
      ctx.strokeStyle = 'rgba(232,200,122,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(232,200,122,0.28)';
      ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = t * 0.8 + i * (Math.PI / 3);
        const r = 48;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + Math.PI / 2);
        ctx.strokeStyle = '#E8C87A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-4, -4); ctx.lineTo(4, 4);
        ctx.moveTo(4, -4); ctx.lineTo(-4, 4);
        ctx.stroke();
        ctx.restore();
      }
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 20 + pulse * 8);
      g.addColorStop(0, `rgba(245,220,160,${0.7 * pulse + 0.2})`);
      g.addColorStop(1, 'rgba(245,220,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI * 2); ctx.fill();
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={140} height={140} style={{ display: 'block', marginBottom: 24 }} />;
}
function AvatarCard({ base, onPick }) {
  const ref = useRef(null);
  useEffect(() => {
    const cvs = ref.current; if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const baseStyle = { code: base.code, skin: base.code === 'girl' ? '#F4CBA4' : '#EFC098' };
    let ct = 0, raf;
    function anim() {
      ct += 0.016;
      ctx.clearRect(0, 0, 220, 220);
      ctx.save();
      ctx.translate(110, 130);
      ctx.scale(2.2, 2.2);
      drawSpirit(ctx, 0, 0, ct, 0, 0.2, [], baseStyle, null, null);
      ctx.restore();
      raf = requestAnimationFrame(anim);
    }
    anim();
    return () => cancelAnimationFrame(raf);
  }, [base.code]);

  return (
    <button onClick={onPick} style={{
      background: 'radial-gradient(circle at 50% 30%, rgba(232,200,122,0.08), rgba(10,8,26,0.65))',
      border: '1px solid rgba(232,200,122,0.35)',
      borderRadius: 6, padding: '28px 34px 24px',
      cursor: 'pointer', color: 'inherit',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
      minWidth: 200, transition: 'all 0.3s',
      boxShadow: '0 0 0 0 rgba(232,200,122,0.15), inset 0 0 20px rgba(232,200,122,0.05)'
    }}
      onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 0 0 6px rgba(232,200,122,0.12), inset 0 0 30px rgba(232,200,122,0.14)'; e.currentTarget.style.borderColor = 'rgba(232,200,122,0.75)'; e.currentTarget.style.transform = 'translateY(-4px)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.boxShadow = '0 0 0 0 rgba(232,200,122,0.15), inset 0 0 20px rgba(232,200,122,0.05)'; e.currentTarget.style.borderColor = 'rgba(232,200,122,0.35)'; e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      <canvas ref={ref} width={220} height={220} style={{ display: 'block' }} />
      <div style={{ fontFamily: '"Cormorant Garamond",Georgia,serif', fontSize: 20, color: '#F5DCA0', fontWeight: 600 }}>{base.title_en || base.code}</div>
      <div style={{ fontFamily: '"Cairo","Tajawal",system-ui,sans-serif', fontSize: 18, color: 'rgba(240,228,200,0.72)', direction: 'rtl' }}>{base.title_ar || base.code}</div>
      <div style={{ marginTop: 6, fontFamily: '"Inter",system-ui,sans-serif', fontSize: 9.5, letterSpacing: 2.4, color: 'rgba(232,200,122,0.55)', textTransform: 'uppercase' }}>Choose</div>
    </button>
  );
}
