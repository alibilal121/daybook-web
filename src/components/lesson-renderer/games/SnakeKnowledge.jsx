import { uiText } from "../../../lib/uiText.js";
import { useEffect, useRef, useState, useCallback } from 'react';
import { makeGame } from '../gameKit.jsx';
import {
  makeAudioCtx, sfxCorrect, sfxWrong, sfxHit, sfxOver, sfxMilestone,
  vibrate, roundRect, rand, normalizeStatements,
} from './gameShared.js';
import { drawCharacter, authHeaders } from '../../../pages/adventure/engine/index.js';
import { useLocale } from '../../../contexts/LocaleContext';

// Flight physics — the rider accelerates, drags, and keeps momentum.
const FLY_ACCEL = 1700;   // px/s²
const FLY_DRAG  = 2.6;    // 1/s
const FLY_MAX   = 340;    // px/s

const HS_KEY = 'snake_best_v2';
const getBest = () => { try { return parseInt(localStorage.getItem(HS_KEY) || '0', 10); } catch { return 0; } };
const setBest = (v) => { try { localStorage.setItem(HS_KEY, String(v)); } catch {} };

const T = {
  title:        '\u062b\u0639\u0628\u0627\u0646 \u0627\u0644\u0645\u0639\u0631\u0641\u0629',
  start:        '\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628',
  again:        '\u0627\u0644\u0639\u0628 \u0645\u062c\u062f\u062f\u064b\u0627',
  paused:       '\u0645\u062a\u0648\u0642\u0641 \u0645\u0624\u0642\u062a\u064b\u0627',
  resume:       '\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0644\u0639\u0628',
  ended:        '\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629',
  best:         '\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629',
  newRec:       '\u2B50 \u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!',
  firstPlay:    '\u0627\u0644\u0639\u0628 \u0623\u0648\u0644 \u062c\u0648\u0644\u0629',
  easy:         '\u0633\u0647\u0644',
  medium:       '\u0645\u062a\u0648\u0633\u0637',
  hard:         '\u0635\u0639\u0628',
  instr:        '\u062d\u0631\u0643 \u0627\u0644\u062b\u0639\u0628\u0627\u0646 \u0628\u0627\u0644\u0623\u0633\u0647\u0645 \u0648\u0627\u0644\u062a\u0642\u0637 \u0627\u0644\u062c\u0645\u0644 \u0627\u0644\u0635\u062d\u064a\u062d\u0629',
};

function Inner({ props, onAnswer, locked, replay }) {
  const { t } = useLocale();
  const mode = props?.mode === 'adventure' ? 'adventure' : 'lesson';
  const isAdventure = mode === 'adventure';

  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const lastTRef = useRef(null);
  const audioRef = useRef(makeAudioCtx());
  const mutedRef = useRef(false);

  const sRef = useRef({
    W: 0, H: 0, DPR: 1, t: 0,
    statements: [],
    head: { x: 0, y: 0 },
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    trail: [],
    vel: { x: 0, y: 0 },
    keysDown: new Set(),
    targetLen: 6,
    SEG_SPACING: 9,
    BASE_SPEED: 5.2,   // flying rider — much faster than the old snake
    hearts: 3, maxHearts: 3,
    score: 0, combo: 0, invuln: 0,
    correctCount: 0, wrongCount: 0,
    bubbles: [],
    enemies: [],
    particles: [],
    ambient: [],
    reducedMotion: false,
    correctToWin: 4,
    lastMilestone: 0,
    nextFastEnemyAt: 8,
    flash: null, shakeAmt: 0,
    finished: false, difficulty: 1,
    riderPhase: 0, riderFacing: 1,
    riderCode: null, riderVariant: null,
  });

  const [phase, setPhase] = useState('start');
  const [heartsMax, setHeartsMax] = useState(3);
  const [heartsLive, setHeartsLive] = useState(null);
  const [hudScore, setHudScore] = useState(0);
  const [hudHearts, setHudHearts] = useState(3);
  const [hudCombo, setHudCombo] = useState(0);
  const [difficulty, setDifficulty] = useState(1);
  const [muted, setMuted] = useState(false);
  const [final, setFinal] = useState({ score: 0, isNew: false, rating: '' });

  useEffect(() => { sRef.current.difficulty = difficulty; }, [difficulty]);
  useEffect(() => { mutedRef.current = muted; }, [muted]);

  // Adventure mode: read hearts_max + live count from the server.
  useEffect(() => {
    if (!isAdventure) return;
    let alive = true;
    fetch('/api/adventure/hearts', { headers: authHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!alive || !d) return;
        const max = d.hearts_max || 3;
        const live = Math.max(0, Math.min(max, d.hearts || 0));
        setHeartsMax(max);
        setHeartsLive(live);
        sRef.current.maxHearts = max;
        sRef.current.hearts = live;
        // Reflect the server values in the game HUD immediately.
        setHudHearts(live);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [isAdventure]);

  useEffect(() => {
    const s = sRef.current;
    s.statements = normalizeStatements(props?.statements);
    if (!s.statements.length) {
      s.statements = [
        { text: '\u0627\u0644\u062d\u0631\u0627\u0631\u0629 \u062a\u0646\u062a\u0642\u0644 \u0645\u0646 \u0627\u0644\u0623\u0633\u062e\u0646 \u0625\u0644\u0649 \u0627\u0644\u0623\u0628\u0631\u062f', ok: true },
        { text: '\u0627\u0644\u0645\u0627\u0621 \u0644\u0647 \u062d\u0631\u0627\u0631\u0629 \u0646\u0648\u0639\u064a\u0629 \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u062d\u062f\u064a\u062f', ok: false },
      ];
    }
    s.correctToWin = Math.max(2, Math.min(8, Number(props?.correctToWin) || 4));
  }, [props?.statements, props?.correctToWin]);

  useEffect(() => {
    sRef.current.riderCode = props?.riderCode || null;
    sRef.current.riderVariant = props?.riderVariant || null;
  }, [props?.riderCode, props?.riderVariant]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      sRef.current.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const s = sRef.current;
      s.DPR = Math.min(window.devicePixelRatio || 1, 2);
      s.W = r.width; s.H = r.height;
      const cvs = canvasRef.current;
      if (!cvs) return;
      cvs.width = s.W * s.DPR;
      cvs.height = s.H * s.DPR;
      const ctx = cvs.getContext('2d');
      if (ctx) ctx.setTransform(s.DPR, 0, 0, s.DPR, 0, 0);
      s.head.x = s.W / 2; s.head.y = s.H / 2;
      s.ambient = Array.from({ length: 5 }, (_, i) => ({
        x: Math.random() * s.W, y: Math.random() * s.H,
        r: 60 + Math.random() * 70,
        dx: (Math.random() - 0.5) * 8, dy: (Math.random() - 0.5) * 8,
        c: ['#EEE9F8', '#E7F1EC', '#FBEFE9'][i % 3],
      }));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const HELD = new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
    const down = (e) => {
      const k = e.key.toLowerCase();
      if (HELD.has(k)) { e.preventDefault(); sRef.current.keysDown.add(k); }
      if (e.key === ' ' && phase === 'playing') setPhase('paused');
    };
    const up = (e) => { sRef.current.keysDown.delete(e.key.toLowerCase()); };
    const blur = () => sRef.current.keysDown.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'playing') return;
    lastTRef.current = null;
    const step = (ts) => {
      if (lastTRef.current === null) lastTRef.current = ts;
      const dt = Math.min((ts - lastTRef.current) / 1000, 0.05);
      lastTRef.current = ts;
      update(dt); draw();
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, replay]);

  useEffect(() => {
    resetGame();
    if (isAdventure) {
      audioRef.current.ensure();
      setPhase('playing');
    } else {
      setPhase('start');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay, mode]);

  useEffect(() => () => audioRef.current.close(), []);

  const resetGame = useCallback(() => {
    const s = sRef.current;
    // Adventure mode: maxHearts comes from the admin hearts_max setting.
    // Lesson mode (admin preview): keep the difficulty-derived cap.
    s.maxHearts = isAdventure ? (heartsMax || 3) : (s.difficulty < 1 ? 4 : s.difficulty > 1 ? 2 : 3);
    s.hearts = isAdventure && heartsLive != null ? Math.max(0, Math.min(s.maxHearts, heartsLive)) : s.maxHearts;
    s.score = 0; s.combo = 0; s.invuln = 0; s.t = 0;
    s.nextFastEnemyAt = 8 / s.difficulty;
    s.correctCount = 0; s.wrongCount = 0; s.lastMilestone = 0;
    s.head = { x: s.W * 0.5, y: s.H * 0.5 };
    s.dir = { x: 1, y: 0 }; s.nextDir = { x: 1, y: 0 };
    s.trail = [{ x: s.head.x, y: s.head.y }];
    s.vel = { x: 0, y: 0 };
    s.keysDown = new Set();
    s.riderFacing = 1;
    s.targetLen = 6;
    s.bubbles = []; s.enemies = []; s.particles = [];
    s.flash = null; s.shakeAmt = 0; s.finished = false;
    spawnBubble(); spawnBubble(); spawnEnemy(false);
    setHudScore(0); setHudHearts(s.hearts); setHudCombo(0);
  }, []);

  const measureBubble = (text) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return { w: 100, h: 44 };
    ctx.font = '600 15px Tajawal, system-ui, sans-serif';
    const w = ctx.measureText(text).width + 34;
    return { w, h: 44 };
  };

  const spawnBubble = useCallback(() => {
    const s = sRef.current;
    if (!s.statements.length) return;
    const src = s.statements[Math.floor(Math.random() * s.statements.length)];
    const size = measureBubble(src.text);
    const margin = 70;
    let pos, tries = 0;
    do {
      pos = {
        x: rand(margin, Math.max(margin + 1, s.W - margin - size.w)) + size.w / 2,
        y: rand(margin, Math.max(margin + 1, s.H - margin - size.h)),
      };
      tries++;
    } while (tries < 12 && Math.hypot(pos.x - s.head.x, pos.y - s.head.y) < 70);
    s.bubbles.push({ text: src.text, ok: src.ok, x: pos.x, y: pos.y, w: size.w, h: size.h, life: 0 });
  }, []);

  const spawnEnemy = useCallback((fast) => {
    const s = sRef.current;
    const edge = Math.floor(rand(0, 4));
    const p = edge === 0 ? { x: rand(0, s.W), y: -20 }
            : edge === 1 ? { x: s.W + 20, y: rand(0, s.H) }
            : edge === 2 ? { x: rand(0, s.W), y: s.H + 20 }
            : { x: -20, y: rand(0, s.H) };
    s.enemies.push({ x: p.x, y: p.y, r: fast ? 12 : 16, speed: (fast ? 1.15 : 0.55) * s.difficulty, fast: !!fast });
  }, []);

  const segPos = (dist) => {
    const s = sRef.current;
    let acc = 0;
    for (let i = 0; i < s.trail.length - 1; i++) {
      const a = s.trail[i], b = s.trail[i + 1];
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      if (acc + d >= dist) {
        const f = (dist - acc) / (d || 1);
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      }
      acc += d;
    }
    return s.trail[s.trail.length - 1] || s.head;
  };

  const update = (dt) => {
    const s = sRef.current;
    s.t += dt;
    // ── Direction from held keys — WASD combines for diagonals ──
    let ix = 0, iy = 0;
    if (s.keysDown.has('a') || s.keysDown.has('arrowleft'))  ix -= 1;
    if (s.keysDown.has('d') || s.keysDown.has('arrowright')) ix += 1;
    if (s.keysDown.has('w') || s.keysDown.has('arrowup'))    iy -= 1;
    if (s.keysDown.has('s') || s.keysDown.has('arrowdown'))  iy += 1;
    const mag = Math.hypot(ix, iy);
    const targetDir = mag > 0 ? { x: ix / mag, y: iy / mag } : { x: 0, y: 0 };

    // ── Flight model — accelerate + drag + bounce ────────────────
    s.vel.x += targetDir.x * FLY_ACCEL * dt;
    s.vel.y += targetDir.y * FLY_ACCEL * dt;
    const drag = Math.exp(-FLY_DRAG * dt);
    s.vel.x *= drag;
    s.vel.y *= drag;

    const maxV = (FLY_MAX + Math.min(80, s.score * 2.4)) * s.difficulty;
    const vs = Math.hypot(s.vel.x, s.vel.y);
    if (vs > maxV) {
      s.vel.x = (s.vel.x / vs) * maxV;
      s.vel.y = (s.vel.y / vs) * maxV;
    }
    s.head.x += s.vel.x * dt;
    s.head.y += s.vel.y * dt;

    if (s.head.x < 0)  { s.head.x = 0;  s.vel.x = Math.abs(s.vel.x) * 0.5; }
    if (s.head.x > s.W) { s.head.x = s.W; s.vel.x = -Math.abs(s.vel.x) * 0.5; }
    if (s.head.y < 0)  { s.head.y = 0;  s.vel.y = Math.abs(s.vel.y) * 0.5; }
    if (s.head.y > s.H) { s.head.y = s.H; s.vel.y = -Math.abs(s.vel.y) * 0.5; }

    if (Math.abs(s.vel.x) > 12) s.riderFacing = s.vel.x > 0 ? 1 : -1;

    const speed01 = Math.min(1, vs / maxV);
    s.riderPhase += dt * (1.2 + speed01 * 2.4);

    if (s.invuln > 0) s.invuln -= dt;

    const audio = audioRef.current.ctx;
    for (let i = s.bubbles.length - 1; i >= 0; i--) {
      const b = s.bubbles[i];
      b.life += dt;
      const dx = s.head.x - b.x, dy = s.head.y - b.y;
      if (Math.abs(dx) < b.w / 2 + 14 && Math.abs(dy) < b.h / 2 + 14) {
        s.bubbles.splice(i, 1);
        if (b.ok) {
          s.targetLen++;
          s.combo++; s.correctCount++;
          s.score += 1 + Math.floor(s.combo / 5);
          setHudScore(s.score); setHudCombo(s.combo);
          s.flash = { ok: true, life: 1 };
          sfxCorrect(audio, mutedRef.current, s.combo);
          vibrate(25);
          if (s.score > 0 && s.score % 10 === 0 && s.score !== s.lastMilestone) {
            s.lastMilestone = s.score;
            sfxMilestone(audio, mutedRef.current);
          }
          if (s.correctCount >= s.correctToWin) { finishGame(true); return; }
        } else {
          s.targetLen = Math.max(4, s.targetLen - 1);
          s.combo = 0; s.wrongCount++;
          setHudCombo(0);
          loseHeart();
          s.flash = { ok: false, life: 1 };
          sfxWrong(audio, mutedRef.current);
          vibrate([30, 20, 30]);
          if (s.hearts <= 0) { finishGame(false); return; }
        }
        spawnBubble();
      }
    }
    while (s.bubbles.length < 2) spawnBubble();

    for (let j = 0; j < s.enemies.length; j++) {
      const en = s.enemies[j];
      const ex = s.head.x - en.x, ey = s.head.y - en.y;
      const d = Math.hypot(ex, ey) || 1;
      en.x += (ex / d) * en.speed * dt * 60 / 16.7;
      en.y += (ey / d) * en.speed * dt * 60 / 16.7;
      if (d < en.r + 14 && s.invuln <= 0) {
        s.combo = 0; setHudCombo(0);
        loseHeart();
        sfxHit(audio, mutedRef.current);
        s.flash = { ok: false, life: 1 };
        s.shakeAmt = Math.max(s.shakeAmt, 10);
        vibrate([30, 20, 30]);
        s.invuln = 1.2;
        if (s.hearts <= 0) { finishGame(false); return; }
      }
    }
    if (s.t > s.nextFastEnemyAt && s.score >= 5 && s.enemies.length < 4) {
      spawnEnemy(true);
      s.nextFastEnemyAt = s.t + 14 / s.difficulty;
    }
    if (s.enemies.length < 3 && Math.random() < 0.002) spawnEnemy(false);

    if (s.flash) { s.flash.life -= dt * 1.6; if (s.flash.life <= 0) s.flash = null; }
    s.shakeAmt *= 0.88;

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const p = s.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 250 * dt;
      p.life -= dt * 1.5;
      if (p.life <= 0) s.particles.splice(i, 1);
    }
  };

  const loseHeart = () => {
    const s = sRef.current;
    s.hearts--;
    if (isAdventure) {
      fetch('/api/adventure/hearts/lose', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 1 }),
      })
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d) setHeartsLive(d.hearts); })
        .catch(() => {});
    }
    if (isAdventure) {
      fetch('/api/adventure/hearts/lose', {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: 1 }),
      })
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d) setHeartsLive(d.hearts); })
        .catch(() => {});
    }
    setHudHearts(s.hearts);
    s.invuln = 1.0;
  };

  const finishGame = (correct) => {
    const s = sRef.current;
    if (s.finished) return;
    s.finished = true;
    sfxOver(audioRef.current.ctx, mutedRef.current);
    const total = s.correctCount + s.wrongCount;
    const acc = total ? s.correctCount / total : 0;

    onAnswer?.({ correct, score: s.score, correctCount: s.correctCount, total });

    if (isAdventure) {
      setPhase('ended');
      return;
    }

    const best = getBest();
    const isNew = s.score > best;
    if (isNew) setBest(s.score);

    const rating =
      acc >= 0.9 ? '\u{1F3C6} \u062f\u0642\u0629 \u0645\u0645\u062a\u0627\u0632\u0629' :
      acc >= 0.7 ? '\u{1F44D} \u0623\u062f\u0627\u0621 \u062c\u064a\u062f' :
      acc >= 0.5 ? '\u{1F4AA} \u0627\u0633\u062a\u0645\u0631 \u0628\u0627\u0644\u062a\u062f\u0631\u064a\u0628' :
                    '\u{1F4D6} \u0631\u0627\u062c\u0639 \u0627\u0644\u062f\u0631\u0633';

    setFinal({ score: s.score, isNew, rating });
    setPhase('ended');
  };

  const draw = () => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const s = sRef.current;
    ctx.save();
    if (s.shakeAmt > 0.3) ctx.translate(rand(-s.shakeAmt, s.shakeAmt), rand(-s.shakeAmt, s.shakeAmt));
    ctx.clearRect(-20, -20, s.W + 40, s.H + 40);

    ctx.globalAlpha = 0.5;
    s.ambient.forEach((b) => {
      if (!s.reducedMotion) { b.x += b.dx / 60; b.y += b.dy / 60; }
      if (b.x < -b.r) b.x = s.W + b.r;
      if (b.x > s.W + b.r) b.x = -b.r;
      if (b.y < -b.r) b.y = s.H + b.r;
      if (b.y > s.H + b.r) b.y = -b.r;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.c; ctx.fill();
    });
    ctx.globalAlpha = 1;

    s.bubbles.forEach((b) => {
      const bob = s.reducedMotion ? 0 : Math.sin(b.life * 2.2) * 3;
      ctx.save(); ctx.translate(b.x, b.y + bob);
      roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
      ctx.strokeStyle = '#E9E5F4'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#3A3542';
      ctx.font = '600 15px Tajawal, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1);
      ctx.restore();
    });

    s.enemies.forEach((en) => {
      ctx.beginPath(); ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
      ctx.fillStyle = en.fast ? '#C4534A' : '#F2988A'; ctx.fill();
      ctx.fillStyle = '#3A3542';
      ctx.beginPath(); ctx.arc(en.x - en.r * 0.35, en.y - en.r * 0.2, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(en.x + en.r * 0.35, en.y - en.r * 0.2, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(en.x - en.r * 0.4, en.y + en.r * 0.4);
      ctx.lineTo(en.x + en.r * 0.4, en.y + en.r * 0.4);
      ctx.strokeStyle = '#3A3542'; ctx.lineWidth = 2; ctx.stroke();
    });

    // ── Flying rider — no snake body, just a light motion ribbon ──
    const flicker = s.invuln > 0 ? (Math.floor(s.t * 10) % 2 === 0) : true;
    if (flicker) {
      // ── Comet trail — a soft glow trailing the rider's velocity ──
      const speedV = Math.hypot(s.vel.x, s.vel.y) || 0.001;
      const dx = s.vel.x / speedV;
      const dy = s.vel.y / speedV;
      const trailLen = Math.min(120, 26 + speedV * 0.18);
      const SEG = 16;
      for (let k = SEG; k >= 1; k--) {
        const t01 = k / SEG;
        const alpha = (1 - t01) * 0.55;
        const r = 4 + (1 - t01) * 12;
        const px = s.head.x - dx * (trailLen * t01 + 8);
        const py = s.head.y - dy * (trailLen * t01 + 8);
        const g = ctx.createRadialGradient(px, py, 0, px, py, r * 2);
        g.addColorStop(0, `rgba(247,227,176,${alpha})`);
        g.addColorStop(1, 'rgba(247,227,176,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, r * 2, 0, Math.PI * 2); ctx.fill();
      }

      // ── Bank into the turn — pitch from vy, roll from vx ──
      const pitch = Math.max(-0.6, Math.min(0.6, s.vel.y / 420));
      const roll  = Math.max(-0.6, Math.min(0.6, s.vel.x / 420));

      const bob = s.reducedMotion ? 0 : Math.sin(s.t * 4.2) * 2.5 + Math.sin(s.t * 8.6) * 1.2;
      const speed01 = Math.min(1, speedV / 340);

      drawRider(
        ctx,
        s.head.x,
        s.head.y + bob,
        s.t,
        s.riderPhase,
        Math.max(0.55, speed01),
        pitch,
        s.riderFacing,
        s.riderCode,
        s.riderVariant,
        roll,
      );
    }

    s.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = p.color; ctx.fill();
      ctx.globalAlpha = 1;
    });

    if (s.flash) {
      ctx.fillStyle = s.flash.ok
        ? `rgba(143,207,192,${0.28 * s.flash.life})`
        : `rgba(242,152,138,${0.32 * s.flash.life})`;
      ctx.fillRect(-20, -20, s.W + 40, s.H + 40);
    }
    ctx.restore();
  };

  const startGame = () => {
    audioRef.current.ensure();
    resetGame();
    setPhase('playing');
  };

  const setDir = (name) => {
    const s = sRef.current;
    const d = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[name];
    if (!d) return;
    if (d.x === -s.dir.x && d.y === -s.dir.y) return;
    s.nextDir = d;
  };

  return (
    <div className="w-full">
      <div
        ref={wrapRef}
        className="relative w-full mx-auto bg-surface dark:bg-zinc-900 border border-line dark:border-zinc-700 rounded-2xl overflow-hidden"
        style={{
          aspectRatio: isAdventure ? '3 / 4' : '4 / 3',
          maxWidth: isAdventure ? 520 : 900,
          touchAction: 'none',
        }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

        {(phase === 'playing' || phase === 'paused') && (
          <div className="absolute top-3 left-4 right-4 flex justify-between items-center z-10">
            <div className="bg-white/95 dark:bg-zinc-800/95 rounded-full px-3 py-1 shadow text-sm">
              {'\u2764\uFE0F'.repeat(Math.max(0, hudHearts)) + '\u{1F5A4}'.repeat(Math.max(0, (heartsMax || 3) - hudHearts))}
            </div>
            <div className="flex gap-2 items-center">
              {hudCombo >= 3 && (
                <div className="bg-white/95 dark:bg-zinc-800/95 rounded-full px-3 py-1 shadow text-sm text-red-500">
                  {'\u{1F525}'} {hudCombo}
                </div>
              )}
              <div className="bg-white/95 dark:bg-zinc-800/95 rounded-full px-3 py-1 shadow text-sm">{hudScore}</div>
              <button onClick={() => setPhase('paused')}
                className="w-8 h-8 rounded-full border border-line dark:border-zinc-700 bg-surface dark:bg-zinc-800 flex items-center justify-center text-sm"
                aria-label={T.paused}>{'\u23F8'}</button>
              <button onClick={() => setMuted((m) => !m)}
                className="w-8 h-8 rounded-full border border-line dark:border-zinc-700 bg-surface dark:bg-zinc-800 flex items-center justify-center text-sm"
                aria-label={T.title}>{muted ? '\u{1F507}' : '\u{1F50A}'}</button>
              {typeof props?.onClose === 'function' && (
                <button type="button" onClick={props.onClose} aria-label={t('common.close')} title={t('common.close')}
                  className="w-8 h-8 rounded-full border border-line dark:border-zinc-700 bg-surface dark:bg-zinc-800 flex items-center justify-center text-sm">{'\u2715'}</button>
              )}
              {typeof props?.onToggleFullscreen === 'function' && (
                <button type="button" onClick={props.onToggleFullscreen} aria-label={t('game.fullscreen')} title={t('game.fullscreen')}
                  className="w-8 h-8 rounded-full border border-line dark:border-zinc-700 bg-surface dark:bg-zinc-800 flex items-center justify-center text-sm">{'\u26F6'}</button>
              )}
            </div>
          </div>
        )}

        {!isAdventure && phase === 'start' && (
          <div className="absolute inset-0 bg-[#F6F4FA]/95 dark:bg-zinc-900/95 flex items-center justify-center text-center p-6 z-20">
            <div className="max-w-md">
              <h1 className="text-2xl font-extrabold mb-2">{'\u{1F40D}'} {props?.title || T.title}</h1>
              <p className="text-sm text-slate leading-relaxed mb-4">{T.instr}</p>
              <div className="flex gap-2 justify-center mb-4 flex-wrap">
                {[{ l: T.easy, v: 0.8 }, { l: T.medium, v: 1 }, { l: T.hard, v: 1.3 }].map((d) => (
                  <button key={d.v} onClick={() => setDifficulty(d.v)}
                    className={`px-4 py-2 rounded-xl border-2 text-sm font-bold ${
                      difficulty === d.v
                        ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                        : 'border-line dark:border-zinc-700 bg-surface dark:bg-zinc-800'
                    }`}>{d.l}</button>
                ))}
              </div>
              <div className="text-xs text-slate mb-4">
                {getBest() > 0 ? <>{T.best}: <b className="text-amber-500">{getBest()}</b></> : T.firstPlay}
              </div>
              <button onClick={startGame}
                className="px-8 py-3 rounded-2xl bg-emerald-300 text-emerald-950 font-extrabold text-base hover:opacity-90">
                {T.start}
              </button>
            </div>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 bg-[#F6F4FA]/95 dark:bg-zinc-900/95 flex items-center justify-center text-center p-6 z-20">
            <div>
              <h1 className="text-2xl font-extrabold mb-4">{'\u23F8'} {T.paused}</h1>
              <button onClick={() => setPhase('playing')}
                className="px-8 py-3 rounded-2xl bg-emerald-300 text-emerald-950 font-extrabold">
                {T.resume}
              </button>
            </div>
          </div>
        )}

        {!isAdventure && phase === 'ended' && (
          <div className="absolute inset-0 bg-[#F6F4FA]/95 dark:bg-zinc-900/95 flex items-center justify-center text-center p-6 z-20">
            <div>
              {final.isNew && <div className="text-red-500 font-bold text-xs mb-2">{T.newRec}</div>}
              <h1 className="text-2xl font-extrabold mb-1">{T.ended}</h1>
              <div className="text-5xl font-extrabold text-emerald-700 mb-1">{final.score}</div>
              <div className="text-sm font-bold text-emerald-700 mb-2">{final.rating}</div>
              <div className="text-xs text-slate mb-4">{T.best}: <b className="text-amber-500">{getBest()}</b></div>
              <button onClick={startGame}
                className="px-8 py-3 rounded-2xl bg-emerald-300 text-emerald-950 font-extrabold">
                {T.again}
              </button>
            </div>
          </div>
        )}
      </div>

      {phase === 'playing' && (
        <div className="md:hidden mt-3 flex justify-center">
          <div className="grid grid-cols-3 gap-2" style={{ width: 132 }}>
            <div />
            <button
              onTouchStart={(e) => { e.preventDefault(); setDir('up'); }}
              className="w-10 h-10 rounded-full bg-surface dark:bg-zinc-800 border border-line dark:border-zinc-700 shadow text-lg"
              aria-label={uiText("up")}>{'\u2191'}</button>
            <div />
            <button
              onTouchStart={(e) => { e.preventDefault(); setDir('left'); }}
              className="w-10 h-10 rounded-full bg-surface dark:bg-zinc-800 border border-line dark:border-zinc-700 shadow text-lg"
              aria-label={uiText("left")}>{'\u2190'}</button>
            <button
              onTouchStart={(e) => { e.preventDefault(); setDir('down'); }}
              className="w-10 h-10 rounded-full bg-surface dark:bg-zinc-800 border border-line dark:border-zinc-700 shadow text-lg"
              aria-label={uiText("down")}>{'\u2193'}</button>
            <button
              onTouchStart={(e) => { e.preventDefault(); setDir('right'); }}
              className="w-10 h-10 rounded-full bg-surface dark:bg-zinc-800 border border-line dark:border-zinc-700 shadow text-lg"
              aria-label={uiText("right")}>{'\u2192'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function drawRider(cx, x, y, tt, ph, sp01, pitch, facing, riderCode, riderVariant, roll = 0) {
  // If a shared rider is provided by the parent, use the engine's character
  // so the in-game avatar matches the shelf rider.
  if (riderCode) {
    // Small internal bob on top of the caller's bob, so the sprite
    // reads as airborne at any call-site.
    const internalBob = Math.sin((tt || 0) * 5.2) * 3 + Math.sin((tt || 0) * 11) * 1;
    cx.save();
    cx.translate(x, y + internalBob);
    cx.scale(0.72, 0.72);
    if (facing < 0) cx.scale(-1, 1);
    if (pitch) cx.rotate(pitch * 0.6);
    if (roll)  cx.rotate(roll * 0.7);
    try {
      drawCharacter(cx, 0, 0, tt || 0, ph || 0, Math.max(0.55, sp01 || 0.55), [],
        { code: riderCode, style: 'broomrider',
          variant: riderVariant || (riderCode === 'girl' ? 'scholar' : 'seeker'),
          skin: riderCode === 'girl' ? '#F4CBA4' : '#EFC098' },
        null, null);
    } catch (e) { /* fall through */ }
    cx.restore();
    return;
  }

  const cloakA = '#E8C77A', cloakB = '#C99A3E', skin = '#F7D9BE', hair = '#4A3529';
  const bank = Math.max(-0.3, Math.min(0.3, pitch * 0.5));
  const bob = Math.sin(ph * 2) * (1.6 + sp01 * 1.6);
  const flutter = 0.5 + sp01 * 0.9;
  cx.save();
  cx.translate(x, y + bob);
  cx.scale(facing * 0.62, 0.62);
  cx.rotate(bank);
  cx.save();
  cx.strokeStyle = '#6B4A2A'; cx.lineWidth = 3.4; cx.lineCap = 'round';
  const hw = Math.sin(ph * 2 + 1) * flutter * 1.1;
  cx.beginPath(); cx.moveTo(-38, 11 + hw); cx.lineTo(24, -9); cx.stroke();
  cx.strokeStyle = '#B8862F'; cx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const s = i / 5, bx = -38 - s * 13, by = 11 + hw + s * 9 + Math.sin(tt * 9 + i * 1.3) * flutter * 2.4;
    cx.beginPath(); cx.moveTo(-38, 11 + hw); cx.lineTo(bx, by); cx.stroke();
  }
  cx.restore();
  const grad = cx.createLinearGradient(-58, 0, 6, 0);
  grad.addColorStop(0, cloakB); grad.addColorStop(1, cloakA);
  cx.fillStyle = grad;
  for (let c = 0; c < 3; c++) {
    const off = (c - 1) * 6, ripple = Math.sin(tt * 4 + c * 1.7 + ph) * (3 + sp01 * 5);
    cx.beginPath();
    cx.moveTo(-6, -4 + off * 0.4);
    cx.quadraticCurveTo(-30, 2 + off + ripple * 0.5, -50 - c * 6, 6 + off + ripple);
    cx.lineTo(-50 - c * 6, 10 + off + ripple);
    cx.quadraticCurveTo(-28, 10 + off, -6, 6 + off * 0.4);
    cx.closePath(); cx.fill();
  }
  cx.fillStyle = cloakA;
  cx.beginPath();
  cx.moveTo(-10, -6); cx.quadraticCurveTo(6, -10, 16, -2);
  cx.quadraticCurveTo(10, 10, -6, 9); cx.closePath(); cx.fill();
  cx.strokeStyle = cloakA; cx.lineWidth = 5; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(4, -4); cx.quadraticCurveTo(14, 2, 20, -6); cx.stroke();
  const hx = 11, hy = -18;
  cx.fillStyle = skin;
  cx.beginPath(); cx.arc(hx, hy, 10.5, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = hair;
  cx.beginPath();
  cx.arc(hx - 1, hy - 4, 11, Math.PI * 0.95, Math.PI * 2.02);
  cx.lineTo(hx + 10, hy - 2);
  cx.quadraticCurveTo(hx + 4, hy + 3, hx - 9, hy - 1);
  cx.closePath(); cx.fill();
  cx.fillStyle = '#241A0E';
  cx.beginPath(); cx.ellipse(hx + 5, hy - 1, 1.5, 1.7, 0, 0, Math.PI * 2); cx.fill();
  cx.restore();
}

export const SnakeKnowledge = makeGame(Inner, 'SnakeKnowledge');
export default SnakeKnowledge;
