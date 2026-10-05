import { uiText } from "../../../lib/uiText.js";
import { useEffect, useRef, useState, useCallback } from 'react';
import { makeGame } from '../gameKit.jsx';
import {
  makeAudioCtx, sfxCorrect, sfxWrong, sfxOver, sfxMilestone,
  vibrate, roundRect, rand, normalizeStatements,
} from './gameShared.js';
import { drawCharacter, authHeaders } from '../../../pages/adventure/engine/index.js';
import { useLocale } from '../../../contexts/LocaleContext';

const HS_KEY = 'catcher_best_v2';
const getBest = () => { try { return parseInt(localStorage.getItem(HS_KEY) || '0', 10); } catch { return 0; } };
const setBest = (v) => { try { localStorage.setItem(HS_KEY, String(v)); } catch {} };

// All UI strings as Unicode-escaped Arabic to survive any paste path
const T = {
  title:        '\u0635\u0627\u0626\u062f \u0627\u0644\u0625\u062c\u0627\u0628\u0627\u062a', // صائد الإجابات
  start:        '\u0627\u0628\u062f\u0623 \u0627\u0644\u0644\u0639\u0628',                    // ابدأ اللعب
  again:        '\u0627\u0644\u0639\u0628 \u0645\u062c\u062f\u062f\u064b\u0627',              // العب مجددًا
  paused:       '\u0645\u062a\u0648\u0642\u0641 \u0645\u0624\u0642\u062a\u064b\u0627',         // متوقف مؤقتًا
  resume:       '\u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u0644\u0639\u0628',        // متابعة اللعب
  ended:        '\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u0644\u0639\u0628\u0629',        // انتهت اللعبة
  best:         '\u0623\u0641\u0636\u0644 \u0646\u062a\u064a\u062c\u0629',                    // أفضل نتيجة
  newRec:       '\u2B50 \u0631\u0642\u0645 \u0642\u064a\u0627\u0633\u064a \u062c\u062f\u064a\u062f!', // ⭐ رقم قياسي جديد!
  firstPlay:    '\u0627\u0644\u0639\u0628 \u0623\u0648\u0644 \u062c\u0648\u0644\u0629',        // العب أول جولة
  easy:         '\u0633\u0647\u0644',                                                          // سهل
  medium:       '\u0645\u062a\u0648\u0633\u0637',                                              // متوسط
  hard:         '\u0635\u0639\u0628',                                                          // صعب
  instr:        '\u0627\u0644\u062a\u0642\u0637 \u0627\u0644\u062c\u0645\u0644 \u0627\u0644\u0635\u062d\u064a\u062d\u0629 \u0648\u062a\u062c\u0646\u0628 \u0627\u0644\u062e\u0627\u0637\u0626\u0629', // التقط الجمل الصحيحة وتجنب الخاطئة
  right:        '\u0623\u062d\u0633\u0646\u062a',                                              // أحسنت
  wrong:        '\u062e\u0637\u0623',                                                          // خطأ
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
    items: [],
    player: { x: 0, y: 0, vx: 0, scale: 1, targetScale: 1 },
    keys: { left: false, right: false },
    riderPhase: 0, riderFacing: 1,
    riderCode: null, riderVariant: null,
    score: 0, power: 3, MAXP: 5, combo: 0,
    correctCount: 0, wrongCount: 0,
    fallSpeed: 55, spawnTimer: 0,
    flash: null, shakeAmt: 0,
    particles: [], ambient: [],
    reducedMotion: false, correctToWin: 4,
    lastMilestone: 0, finished: false, difficulty: 1,
  });

  const [phase, setPhase] = useState('start'); // start | playing | paused | ended
  const [heartsMax, setHeartsMax] = useState(5);
  const [heartsLive, setHeartsLive] = useState(null);
  const [hudScore, setHudScore] = useState(0);
  const [hudPower, setHudPower] = useState(3);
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
        const max = d.hearts_max || 5;
        const live = Math.max(0, Math.min(max, d.hearts || 0));
        setHeartsMax(max);
        setHeartsLive(live);
        sRef.current.MAXP = max;
        sRef.current.power = live;
        // Reflect the server values in the game HUD immediately.
        setHudPower(live);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [isAdventure]);

  // Adventure mode: read hearts_max + live count from the server.
  useEffect(() => {
    if (!isAdventure) return;
    let alive = true;
    fetch('/api/adventure/hearts', { headers: authHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!alive || !d) return;
        setHeartsMax(d.hearts_max || 5);
        setHeartsLive(d.hearts);
        sRef.current.MAXP = d.hearts_max || 5;
        sRef.current.power = Math.min(d.hearts_max || 5, d.hearts || 0);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [isAdventure]);

  // Normalize content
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

  // Canvas sizing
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
      s.player.y = s.H - 70;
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

  // Keyboard
  useEffect(() => {
    const map = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
    const down = (e) => {
      const k = map[e.key.toLowerCase()];
      if (k) { e.preventDefault(); sRef.current.keys[k] = true; }
      if (e.key === ' ' && phase === 'playing') setPhase('paused');
    };
    const up = (e) => {
      const k = map[e.key.toLowerCase()];
      if (k) sRef.current.keys[k] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [phase]);

  // Game loop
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

  // Reset on replay
  useEffect(() => {
    resetGame();
    if (isAdventure) {
      // In adventure mode, auto-start immediately (no start screen)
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
    // Adventure mode: MAXP comes from the admin hearts_max setting.
    // Lesson mode (admin preview): keep the difficulty-derived cap.
    s.MAXP = isAdventure ? (heartsMax || 5) : (s.difficulty < 1 ? 6 : s.difficulty > 1 ? 4 : 5);
    s.score = 0;
    // Start with the live heart count (adventure) or 3 (lesson mode).
    s.power = isAdventure && heartsLive != null ? Math.max(0, Math.min(s.MAXP, heartsLive)) : Math.min(s.MAXP, 3);
    s.combo = 0;
    s.fallSpeed = 55; s.t = 0; s.correctCount = 0; s.wrongCount = 0;
    s.lastMilestone = 0; s.items = []; s.particles = [];
    s.player.x = s.W / 2; s.player.vx = 0;
    s.player.scale = 1; s.player.targetScale = 1;
    s.spawnTimer = 0; s.flash = null; s.shakeAmt = 0;
    s.finished = false;
    setHudScore(0); setHudPower(s.power); setHudCombo(0);
  }, []);

  const spawnItem = useCallback(() => {
    const s = sRef.current;
    if (!s.statements.length) return;
    const src = s.statements[Math.floor(Math.random() * s.statements.length)];
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.font = '600 14px Tajawal, system-ui, sans-serif';
    const w = ctx.measureText(src.text).width + 28;
    const h = 38;
    const margin = w / 2 + 10;
    let x, tries = 0;
    do { x = rand(margin, Math.max(margin + 1, s.W - margin)); tries++; }
    while (tries < 10 && s.items.some((it) => it.y < 80 && Math.abs(it.x - x) < w * 0.7));
    s.items.push({
      text: src.text, ok: src.ok, w, h, x, y: -30,
      speed: s.fallSpeed * s.difficulty + rand(-8, 12),
    });
  }, []);

  const update = (dt) => {
    const s = sRef.current;
    s.t += dt;
    s.fallSpeed = 55 + Math.min(85, s.score * 2.4);

    const ACC = 1116;
    if (s.keys.left) s.player.vx -= ACC * dt;
    if (s.keys.right) s.player.vx += ACC * dt;
    s.player.vx *= 0.90;
    s.player.x += s.player.vx * dt;
    const half = 34 * s.player.scale;
    s.player.x = Math.max(half, Math.min(s.W - half, s.player.x));
    s.player.targetScale = 0.7 + (s.power / s.MAXP) * 0.68;
    s.player.scale += (s.player.targetScale - s.player.scale) * Math.min(1, dt * 6);

    const sp01 = Math.min(1, Math.abs(s.player.vx) / 300);
    s.riderPhase += dt * (1 + sp01 * 1.2);
    if (Math.abs(s.player.vx) > 15) s.riderFacing = s.player.vx > 0 ? 1 : -1;

    s.spawnTimer -= dt;
    const maxOn = (s.score > 10 ? 3 : 2) + (s.difficulty > 1 ? 1 : 0);
    if (s.spawnTimer <= 0 && s.items.length < maxOn) {
      spawnItem(); s.spawnTimer = rand(0.85, 1.5) / s.difficulty;
    }

    const pTop = s.player.y - 30 * s.player.scale;
    for (let i = s.items.length - 1; i >= 0; i--) {
      const it = s.items[i];
      it.y += it.speed * dt;
      if (it.y + it.h / 2 > pTop && it.y - it.h / 2 < s.player.y + 26 * s.player.scale
          && Math.abs(it.x - s.player.x) < half + it.w / 2 * 0.55) {
        s.items.splice(i, 1);
        const audio = audioRef.current.ctx;
        if (it.ok) {
          s.power = Math.min(s.MAXP, s.power + 1);
          s.combo++; s.correctCount++;
          s.score += 1 + Math.floor(s.combo / 5);
          setHudScore(s.score); setHudPower(s.power); setHudCombo(s.combo);
          s.flash = { ok: true, life: 1 };
          sfxCorrect(audio, mutedRef.current, s.combo);
          vibrate(25);
          if (s.score > 0 && s.score % 10 === 0 && s.score !== s.lastMilestone) {
            s.lastMilestone = s.score; sfxMilestone(audio, mutedRef.current);
          }
          if (s.correctCount >= s.correctToWin) { finishGame(true); return; }
        } else {
          s.power = Math.max(0, s.power - 1);
      // Persist the loss to the shared hearts system.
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
      // Persist the loss to the shared hearts system.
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
          s.combo = 0; s.wrongCount++;
          setHudPower(s.power); setHudCombo(0);
          s.flash = { ok: false, life: 1 };
          sfxWrong(audio, mutedRef.current);
          s.shakeAmt = Math.max(s.shakeAmt, 7);
          vibrate([30, 20, 30]);
          if (s.power <= 0) { finishGame(false); return; }
        }
        continue;
      }
      if (it.y - it.h / 2 > s.H + 20) s.items.splice(i, 1);
    }

    if (s.flash) { s.flash.life -= dt * 1.6; if (s.flash.life <= 0) s.flash = null; }
    s.shakeAmt *= 0.88;

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const p = s.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 250 * dt;
      p.life -= dt * 1.5;
      if (p.life <= 0) s.particles.splice(i, 1);
    }
  };

  const finishGame = (correct) => {
    const s = sRef.current;
    if (s.finished) return;
    s.finished = true;
    sfxOver(audioRef.current.ctx, mutedRef.current);
    const total = s.correctCount + s.wrongCount;
    const acc = total ? s.correctCount / total : 0;

    // Always report to parent
    onAnswer?.({
      correct,
      score: s.score,
      correctCount: s.correctCount,
      total,
    });

    // In adventure mode, no end screen — parent decides what happens next
    if (isAdventure) {
      setPhase('ended');
      return;
    }

    // In lesson mode, show the end screen with best score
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
    s.items.forEach((it) => {
      roundRect(ctx, it.x - it.w / 2, it.y - it.h / 2, it.w, it.h, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
      ctx.strokeStyle = '#E9E5F4'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#3A3542';
      ctx.font = '600 14px Tajawal, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(it.text, it.x, it.y + 1);
    });
    ctx.save();
    ctx.translate(s.player.x, s.player.y);
    ctx.scale(s.player.scale, s.player.scale);
    drawRider(ctx, 0, 0, s.t, s.riderPhase, Math.min(1, Math.abs(s.player.vx) / 300),
      Math.max(-0.25, Math.min(0.25, -s.player.vx / 900)), s.riderFacing, s.riderCode, s.riderVariant);
    ctx.restore();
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
              {'\u2B50'.repeat(Math.min(hudPower, heartsMax || 5)) + '\u2606'.repeat(Math.max(0, (heartsMax || 5) - hudPower))}
            </div>
            <div className="flex gap-2 items-center">
              {hudCombo >= 3 && (
                <div className="bg-white/95 dark:bg-zinc-800/95 rounded-full px-3 py-1 shadow text-sm text-red-500">
                  {'\u{1F525}'} {hudCombo}
                </div>
              )}
              <div className="bg-white/95 dark:bg-zinc-800/95 rounded-full px-3 py-1 shadow text-sm">
                {hudScore}
              </div>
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

        {/* Start screen — lesson mode only */}
        {!isAdventure && phase === 'start' && (
          <div className="absolute inset-0 bg-[#F6F4FA]/95 dark:bg-zinc-900/95 flex items-center justify-center text-center p-6 z-20">
            <div className="max-w-md">
              <h1 className="text-2xl font-extrabold mb-2">{'\u2B50'} {props?.title || T.title}</h1>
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

        {/* End screen — lesson mode only */}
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
        <div className="flex justify-between mt-3 px-2 md:hidden">
          <button
            className="w-14 h-14 rounded-full bg-surface dark:bg-zinc-800 border border-line dark:border-zinc-700 shadow text-2xl"
            onTouchStart={(e) => { e.preventDefault(); sRef.current.keys.left = true; }}
            onTouchEnd={(e) => { e.preventDefault(); sRef.current.keys.left = false; }}
            aria-label={uiText("left")}>{'\u2190'}</button>
          <button
            className="w-14 h-14 rounded-full bg-surface dark:bg-zinc-800 border border-line dark:border-zinc-700 shadow text-2xl"
            onTouchStart={(e) => { e.preventDefault(); sRef.current.keys.right = true; }}
            onTouchEnd={(e) => { e.preventDefault(); sRef.current.keys.right = false; }}
            aria-label={uiText("right")}>{'\u2192'}</button>
        </div>
      )}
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

export const AnswerCatcher = makeGame(Inner, 'AnswerCatcher');
export default AnswerCatcher;
