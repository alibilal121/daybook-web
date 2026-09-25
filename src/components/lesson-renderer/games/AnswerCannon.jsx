import { useEffect, useRef, useState, useCallback } from 'react';
import { makeGame } from '../gameKit.jsx';
import {
  makeAudioCtx, sfxCorrect, sfxWrong, sfxHit, sfxOver, sfxMilestone,
  sfxShoot, sfxBounce, sfxWarn,
  vibrate, roundRect, rand, normalizeQuestions,
} from './gameShared.js';
import { drawCharacter } from '../../../pages/adventure/engine/index.js';
import { useLocale } from '../../../contexts/LocaleContext';

const HS_KEY = 'cannon_best_v2';
const getBest = () => { try { return parseInt(localStorage.getItem(HS_KEY) || '0', 10); } catch { return 0; } };
const setBest = (v) => { try { localStorage.setItem(HS_KEY, String(v)); } catch {} };

const T = {
  title:    '\u0645\u062f\u0641\u0639 \u0627\u0644\u0625\u062c\u0627\u0628\u0627\u062a',
  start:    '\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628',
  again:    '\u0627\u0644\u0639\u0628 \u0645\u062c\u062f\u062f\u064b\u0627',
  paused:   '\u0645\u062a\u0648\u0642\u0641 \u0645\u0624\u0642\u062a\u064b\u0627',
  resume:   '\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0644\u0639\u0628',
  ended:    '\u0648\u0635\u0644\u062a \u0627\u0644\u0641\u0642\u0627\u0639\u0627\u062a!',
  best:     '\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629',
  newRec:   '\u2B50 \u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!',
  firstPlay:'\u0627\u0644\u0639\u0628 \u0623\u0648\u0644 \u062c\u0648\u0644\u0629',
  easy:     '\u0633\u0647\u0644',
  medium:   '\u0645\u062a\u0648\u0633\u0637',
  hard:     '\u0635\u0639\u0628',
  instr:    '\u0648\u062c\u0651\u0647 \u0627\u0644\u0645\u062f\u0641\u0639 \u0646\u062d\u0648 \u0627\u0644\u0641\u0642\u0627\u0639\u0629 \u0627\u0644\u0635\u062d\u064a\u062d\u0629',
  guide:    '\u0635\u0648\u0651\u0628 \u0646\u062d\u0648 \u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0635\u062d\u064a\u062d\u0629 \u0641\u0642\u0637',
};

function Inner({ props, onAnswer, locked, replay }) {
  const { t: tr } = useLocale();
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
    dangerY: 0,
    questions: [],
    qIndex: -1,
    currentQ: null,
    wrongPool: [],
    bubbles: [],
    projectiles: [],
    particles: [],
    ambient: [],
    cannon: { x: 0, y: 0, angle: 0, targetAngle: 0, recoil: 0 },
    keyRot: { left: false, right: false },
    score: 0, streak: 0,
    correctCount: 0, wrongCount: 0,
    correctToWin: 4,
    accumTimer: 0, fireTimer: 0, warnTimer: 0,
    FIRE_INTERVAL: 0.3,
    PROJ_SPEED: 625,
    ACCUM_INTERVAL: 5.2,
    MAX_BUBBLES: 8,
    MAXA: 1.15,
    reducedMotion: false,
    lastMilestone: 0,
    flash: null, shakeAmt: 0,
    toast: null,
    finished: false, difficulty: 1,
    riderPhase: 0,
  });

  const [phase, setPhase] = useState('start');
  const [hudScore, setHudScore] = useState(0);
  const [hudStreak, setHudStreak] = useState(0);
  const [hudQ, setHudQ] = useState('');
  const [difficulty, setDifficulty] = useState(1);
  const [muted, setMuted] = useState(false);
  const [final, setFinal] = useState({ score: 0, isNew: false, rating: '' });

  useEffect(() => { sRef.current.difficulty = difficulty; }, [difficulty]);
  useEffect(() => { mutedRef.current = muted; }, [muted]);

  useEffect(() => {
    const s = sRef.current;
    s.questions = normalizeQuestions(props?.questions);
    if (!s.questions.length) {
      s.questions = [
        { q: '\u0645\u0627 \u0631\u0645\u0632 \u0627\u0644\u062d\u0631\u0627\u0631\u0629\u061f', correct: 'q', wrong: ['T', 'H', 'C'] },
        { q: '\u0645\u0627 \u0648\u062d\u062f\u0629 \u0627\u0644\u062d\u0631\u0627\u0631\u0629 \u0627\u0644\u0646\u0648\u0639\u064a\u0629\u061f', correct: 'J/g\u00B0C', wrong: ['J/\u00B0C', 'g/\u00B0C'] },
      ];
    }
    s.correctToWin = Math.max(2, Math.min(8, Number(props?.correctToWin) || 4));
  }, [props?.questions, props?.correctToWin]);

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
      s.dangerY = s.H - 110;
      s.cannon.x = s.W / 2;
      s.cannon.y = s.H - 42;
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
    const map = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
    const down = (e) => {
      const k = map[e.key.toLowerCase()];
      if (k) { e.preventDefault(); sRef.current.keyRot[k] = true; }
      if (e.key === ' ' && phase === 'playing') setPhase('paused');
    };
    const up = (e) => {
      const k = map[e.key.toLowerCase()];
      if (k) sRef.current.keyRot[k] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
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

  const measureBubble = (text) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return { w: 100, h: 40 };
    ctx.font = '700 14px Tajawal, system-ui, sans-serif';
    const w = Math.max(56, ctx.measureText(text).width + 30);
    return { w, h: w < 70 ? 46 : 40 };
  };

  const placeBubble = useCallback((text, correct, band) => {
    const s = sRef.current;
    const size = measureBubble(text);
    let pos, tries = 0;
    do {
      pos = {
        x: rand(size.w / 2 + 16, Math.max(size.w / 2 + 17, s.W - size.w / 2 - 16)),
        y: rand(band[0], Math.max(band[0] + 1, band[1])),
      };
      tries++;
    } while (tries < 20 && s.bubbles.some((b) => Math.hypot(b.x - pos.x, b.y - pos.y) < (b.size.w + size.w) / 2 * 0.55));
    s.bubbles.push({ text, correct, x: pos.x, y: pos.y, size, phase: rand(0, 6), pop: 0, hits: 0, flash: 0 });
  }, []);

  const nextQuestion = useCallback(() => {
    const s = sRef.current;
    s.bubbles = [];
    s.accumTimer = 0;
    if (!s.questions.length) return;
    s.qIndex = (s.qIndex + 1) % s.questions.length;
    const Q = s.questions[s.qIndex];
    s.currentQ = Q;
    setHudQ(Q.q);
    s.wrongPool = Q.wrong.slice().sort(() => Math.random() - 0.5);
    placeBubble(Q.correct, true, [70, 120]);
    const startWrong = Math.min(3, s.wrongPool.length);
    for (let i = 0; i < startWrong; i++) placeBubble(s.wrongPool.shift(), false, [70, 150]);
  }, [placeBubble]);

  const resetGame = useCallback(() => {
    const s = sRef.current;
    s.MAX_BUBBLES = s.difficulty < 1 ? 9 : s.difficulty > 1 ? 7 : 8;
    s.score = 0; s.streak = 0; s.t = 0;
    s.fireTimer = 0; s.warnTimer = 0;
    s.correctCount = 0; s.wrongCount = 0; s.lastMilestone = 0;
    s.projectiles = []; s.particles = [];
    s.cannon.angle = 0; s.cannon.targetAngle = 0; s.cannon.recoil = 0;
    s.qIndex = -1;
    s.flash = null; s.shakeAmt = 0; s.toast = null; s.finished = false;
    setHudScore(0); setHudStreak(0);
    nextQuestion();
  }, [nextQuestion]);

  const spawnParticles = (x, y, color, n) => {
    const s = sRef.current;
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(60, 220);
      s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color });
    }
  };

  const setAimToward = useCallback((px, py) => {
    const s = sRef.current;
    const dx = px - s.cannon.x, dy = py - s.cannon.y;
    const a = Math.atan2(dx, -dy);
    s.cannon.targetAngle = Math.max(-s.MAXA, Math.min(s.MAXA, a));
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const move = (cx, cy) => {
      const r = wrap.getBoundingClientRect();
      setAimToward(cx - r.left, cy - r.top);
    };
    const onMouseMove = (e) => move(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      const t = e.touches[0];
      if (t) move(t.clientX, t.clientY);
    };
    wrap.addEventListener('mousemove', onMouseMove);
    wrap.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      wrap.removeEventListener('mousemove', onMouseMove);
      wrap.removeEventListener('touchmove', onTouchMove);
    };
  }, [setAimToward]);

  const finishGame = (correct) => {
    const s = sRef.current;
    if (s.finished) return;
    s.finished = true;
    sfxOver(audioRef.current.ctx, mutedRef.current);
    const total = s.correctCount + s.wrongCount;
    const acc = total ? s.correctCount / total : 0;
    onAnswer?.({ correct, score: s.score, correctCount: s.correctCount, total });

    if (isAdventure) { setPhase('ended'); return; }

    const best = getBest();
    const isNew = s.score > best;
    if (isNew) setBest(s.score);
    const rating =
      acc >= 0.85 ? '\u{1F3C6} \u062a\u0635\u0648\u064a\u0628 \u0645\u0645\u062a\u0627\u0632' :
      acc >= 0.6  ? '\u{1F44D} \u0623\u062f\u0627\u0621 \u062c\u064a\u062f' :
      acc >= 0.4  ? '\u{1F4AA} \u0627\u0633\u062a\u0645\u0631 \u0628\u0627\u0644\u062a\u062f\u0631\u064a\u0628' :
                     '\u{1F4D6} \u0631\u0627\u062c\u0639 \u0627\u0644\u062f\u0631\u0633';
    setFinal({ score: s.score, isNew, rating });
    setPhase('ended');
  };

  const update = (dt) => {
    const s = sRef.current;
    s.t += dt;
    s.riderPhase += dt * 1.3;

    if (s.keyRot.left) s.cannon.targetAngle -= 3.2 * dt;
    if (s.keyRot.right) s.cannon.targetAngle += 3.2 * dt;
    s.cannon.targetAngle = Math.max(-s.MAXA, Math.min(s.MAXA, s.cannon.targetAngle));
    s.cannon.angle += (s.cannon.targetAngle - s.cannon.angle) * Math.min(1, dt * 10);
    s.cannon.recoil *= 0.85;

    const audio = audioRef.current.ctx;
    s.fireTimer -= dt;
    if (s.fireTimer <= 0) {
      s.fireTimer = s.FIRE_INTERVAL / s.difficulty;
      s.cannon.recoil = 6; sfxShoot(audio, mutedRef.current);
      const bx = s.cannon.x + Math.sin(s.cannon.angle) * 48;
      const by = s.cannon.y - Math.cos(s.cannon.angle) * 48;
      s.projectiles.push({
        x: bx, y: by,
        vx: Math.sin(s.cannon.angle) * s.PROJ_SPEED,
        vy: -Math.cos(s.cannon.angle) * s.PROJ_SPEED,
      });
      spawnParticles(bx, by, '232,199,122', 3);
    }

    // Decay hit-flash on every bubble
    s.bubbles.forEach((b) => { if (b.flash > 0) b.flash = Math.max(0, b.flash - dt); });

    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const p = s.projectiles[i];
      // Sub-step the movement so a fast projectile can never skip past a bubble.
      const SUBSTEPS = 4;
      const subDt = dt / SUBSTEPS;
      let consumed = false;
      for (let k = 0; k < SUBSTEPS && !consumed; k++) {
        p.x += p.vx * subDt; p.y += p.vy * subDt;
        for (let j = 0; j < s.bubbles.length; j++) {
          const b = s.bubbles[j];
          if (b.pop > 0) continue;
          const hw = b.size.w / 2, hh = b.size.h / 2;
          if (Math.abs(p.x - b.x) < hw && Math.abs(p.y - b.y) < hh) {
            consumed = true;
            b.hits = (b.hits || 0) + 1;
            b.flash = 0.35;
            if (b.correct) {
              if (b.hits < 3) {
                // First two hits — spark, sound, bubble stays
                spawnParticles(p.x, p.y, '247,227,176', s.reducedMotion ? 4 : 12);
                sfxBounce(audio, mutedRef.current);
                vibrate(15);
              } else {
                // Third hit — the bubble pops, reward
                b.pop = 0.001;
                s.streak++; s.correctCount++;
                s.score += 1 + Math.floor(s.streak / 5);
                setHudScore(s.score); setHudStreak(s.streak);
                spawnParticles(b.x, b.y, '143,207,192', s.reducedMotion ? 6 : 22);
                s.toast = { text: '\u0623\u062d\u0633\u0646\u062a', life: 1 };
                sfxCorrect(audio, mutedRef.current, s.streak);
                vibrate(25);
                if (s.score > 0 && s.score % 10 === 0 && s.score !== s.lastMilestone) {
                  s.lastMilestone = s.score;
                  sfxMilestone(audio, mutedRef.current);
                }
                if (s.correctCount >= s.correctToWin) { finishGame(true); return; }
                setTimeout(nextQuestion, 460);
              }
            } else {
              // Wrong answer — a straight penalty, one hit is enough
              s.wrongCount++;
              spawnParticles(p.x, p.y, '201,196,217', s.reducedMotion ? 3 : 8);
              sfxBounce(audio, mutedRef.current);
            }
            break;
          }
        }
      }
      if (consumed || p.y < -10 || p.x < -10 || p.x > s.W + 10) {
        s.projectiles.splice(i, 1);
        continue;
      }
    }

    s.accumTimer += dt;
    if (s.accumTimer >= s.ACCUM_INTERVAL / s.difficulty) {
      s.accumTimer = 0;
      s.bubbles.forEach((b) => { if (b.pop <= 0) b.y += 40; });
      const activeCount = s.bubbles.filter((b) => b.pop <= 0).length;
      if (activeCount < s.MAX_BUBBLES) {
        const w = s.wrongPool.length ? s.wrongPool.shift() : genericDecoy();
        placeBubble(w, false, [70, 95]);
      }
    }
    s.bubbles.forEach((b) => {
      if (b.pop > 0) b.pop += dt * 3;
      else b.y += 7.0 * dt * s.difficulty;
    });
    s.bubbles = s.bubbles.filter((b) => b.pop < 1);

    let lowest = 0;
    s.bubbles.forEach((b) => { if (b.pop <= 0) lowest = Math.max(lowest, b.y + b.size.h / 2); });
    const closeness = Math.max(0, (lowest - (s.dangerY - 140)) / 140);
    s.warnTimer -= dt;
    if (closeness > 0.6 && s.warnTimer <= 0) {
      sfxWarn(audio, mutedRef.current);
      s.shakeAmt = Math.max(s.shakeAmt, closeness * 4);
      s.warnTimer = 1.1;
    }
    if (lowest >= s.dangerY) { finishGame(false); return; }

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const p = s.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
      p.life -= dt * 1.6;
      if (p.life <= 0) s.particles.splice(i, 1);
    }

    if (s.toast) { s.toast.life -= dt * 1.3; if (s.toast.life <= 0) s.toast = null; }
    s.shakeAmt *= 0.88;
    if (s.flash) { s.flash.life -= dt * 1.6; if (s.flash.life <= 0) s.flash = null; }
  };

  const genericDecoy = () => {
    const bank = ['\u062b\u0627\u0628\u062a', '\u0635\u0641\u0631', '\u0644\u0627\u0646\u0647\u0627\u064a\u0629', '\u0645\u062a\u063a\u064a\u0631'];
    return bank[Math.floor(Math.random() * bank.length)];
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

    // danger line
    ctx.save();
    ctx.strokeStyle = 'rgba(242,152,138,0.5)';
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(0, s.dangerY);
    ctx.lineTo(s.W, s.dangerY);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // bubbles
    s.bubbles.forEach((b) => {
      const sc = b.pop > 0 ? Math.max(0, 1 - b.pop) : 1;
      if (sc <= 0) return;
      ctx.save();
      ctx.globalAlpha = sc;
      ctx.translate(b.x, b.y);
      const scale = sc + (b.pop > 0 ? 0.6 : 0);
      ctx.scale(scale, scale);
      const bob = (s.reducedMotion || b.pop > 0) ? 0 : Math.sin(s.t * 1.6 + b.phase) * 3;
      ctx.translate(0, bob);
      roundRect(ctx, -b.size.w / 2, -b.size.h / 2, b.size.w, b.size.h, 14);
      ctx.fillStyle = b.pop > 0 ? '#B7E3D6' : 'rgba(255,255,255,0.95)';
      ctx.fill();
      ctx.strokeStyle = '#E9E5F4'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#3A3542';
      ctx.font = '700 14px Tajawal, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.text, 0, 1);
      ctx.restore();
    });

    // projectiles
    s.projectiles.forEach((p) => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#E8C77A'; ctx.fill();
    });

    // particles
    s.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${p.color})`; ctx.fill();
      ctx.globalAlpha = 1;
    });

    // cannon (rider rotated to aim)
    ctx.save();
    ctx.translate(s.cannon.x, s.cannon.y);
    ctx.rotate(s.cannon.angle - Math.PI / 2);
    const push = 14 - s.cannon.recoil;
    drawRider(ctx, push, 0, s.t, s.riderPhase, 0.55, 0, 1, s.riderCode, s.riderVariant);
    ctx.restore();

    // toast
    if (s.toast) {
      ctx.globalAlpha = Math.max(0, s.toast.life);
      ctx.font = '800 22px Tajawal, system-ui, sans-serif';
      ctx.fillStyle = '#4E9C89';
      ctx.textAlign = 'center';
      ctx.fillText(s.toast.text, s.W / 2, s.H * 0.42 - (1 - s.toast.life) * 20);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  const startGame = () => {
    audioRef.current.ensure();
    resetGame();
    setPhase('playing');
  };

  return (
    <div className="w-full">
      <div
        ref={wrapRef}
        className="relative w-full mx-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl overflow-hidden"
        style={{
          aspectRatio: isAdventure ? '3 / 4' : '4 / 3',
          maxWidth: isAdventure ? 520 : 900,
          touchAction: 'none',
          cursor: 'crosshair',
        }}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

        {(phase === 'playing' || phase === 'paused') && (
          <div className="absolute top-3 left-4 right-4 z-10 pointer-events-none">
            <div className="flex justify-between items-center mb-2 pointer-events-auto">
              <div className="flex gap-2 items-center">
                <div className="bg-white/95 dark:bg-zinc-800/95 rounded-full px-3 py-1 shadow text-sm">
                  {hudScore}
                </div>
                {hudStreak >= 3 && (
                  <div className="bg-white/95 dark:bg-zinc-800/95 rounded-full px-3 py-1 shadow text-sm text-red-500">
                    {'\u{1F525}'} {hudStreak}
                  </div>
                )}
              </div>
              <div className="flex gap-2 items-center">
                <button onClick={() => setPhase('paused')}
                  className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 flex items-center justify-center text-sm"
                  aria-label={T.paused}>{'\u23F8'}</button>
                <button onClick={() => setMuted((m) => !m)}
                  className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 flex items-center justify-center text-sm"
                  aria-label={T.title}>{muted ? '\u{1F507}' : '\u{1F50A}'}</button>
              {typeof props?.onClose === 'function' && (
                <button type="button" onClick={props.onClose} aria-label={tr('common.close')} title={tr('common.close')}
                  className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 flex items-center justify-center text-sm">{'\u2715'}</button>
              )}
              {typeof props?.onToggleFullscreen === 'function' && (
                <button type="button" onClick={props.onToggleFullscreen} aria-label={tr('game.fullscreen')} title={tr('game.fullscreen')}
                  className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 flex items-center justify-center text-sm">{'\u26F6'}</button>
              )}
              </div>
            </div>
            <div className="bg-white/95 dark:bg-zinc-800/95 rounded-2xl px-4 py-2 shadow text-center">
              <div className="font-bold text-sm" dir="auto">{hudQ}</div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">{T.guide}</div>
            </div>
          </div>
        )}

        {!isAdventure && phase === 'start' && (
          <div className="absolute inset-0 bg-[#F6F4FA]/95 dark:bg-zinc-900/95 flex items-center justify-center text-center p-6 z-20">
            <div className="max-w-md">
              <h1 className="text-2xl font-extrabold mb-2">{'\u{1F4A3}'} {props?.title || T.title}</h1>
              <p className="text-sm text-zinc-500 leading-relaxed mb-4">{T.instr}</p>
              <div className="flex gap-2 justify-center mb-4 flex-wrap">
                {[{ l: T.easy, v: 0.8 }, { l: T.medium, v: 1 }, { l: T.hard, v: 1.3 }].map((d) => (
                  <button key={d.v} onClick={() => setDifficulty(d.v)}
                    className={`px-4 py-2 rounded-xl border-2 text-sm font-bold ${
                      difficulty === d.v
                        ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                        : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800'
                    }`}>{d.l}</button>
                ))}
              </div>
              <div className="text-xs text-zinc-500 mb-4">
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
              <div className="text-xs text-zinc-500 mb-4">{T.best}: <b className="text-amber-500">{getBest()}</b></div>
              <button onClick={startGame}
                className="px-8 py-3 rounded-2xl bg-emerald-300 text-emerald-950 font-extrabold">
                {T.again}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function drawRider(cx, x, y, tt, ph, sp01, pitch, facing, riderCode, riderVariant) {
  // If a shared rider is provided by the parent, use the engine's character
  // so the in-game avatar matches the shelf rider.
  if (riderCode) {
    cx.save();
    cx.translate(x, y);
    cx.scale(0.72, 0.72);
    if (facing < 0) cx.scale(-1, 1);
    try {
      drawCharacter(cx, 0, 0, tt || 0, ph || 0, sp01 || 0, [],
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

export const AnswerCannon = makeGame(Inner, 'AnswerCannon');
export default AnswerCannon;
