import { uiText } from "../../lib/uiText.js";
// ChooseStage.jsx — the game's opening ritual.
//
// The rider waits at the centre; every school book the student is
// enrolled in orbits as a small crystal in its own accent color.
// Picking one is the promise to "focus on that book first". The chosen
// book's id is stored as adventure_material and the world begins.

import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useLocale } from '../../contexts/LocaleContext';
import { drawCharacter } from './engine/character.js';
import {
  drawBookCrystal,
  storeMaterial,
} from './engine/materials.js';

const UI = {
  bg0: '#05060F',
  bg1: '#0C0B22',
  bg2: '#1A0F33',
  bg3: '#2C1442',
  gold: '#E8C87A',
  goldLit: '#F7E3B0',
  goldDim: 'rgba(232,200,122,0.42)',
  text: '#F2E8D2',
  textDim: 'rgba(242,232,210,0.55)',
  ink: '#0A0818',
  serif: '"Cormorant Garamond", Georgia, serif',
  sans: '"Inter", system-ui, sans-serif',
  arabic: '"Cairo", "Tajawal", system-ui, sans-serif',
};

export default function ChooseStage({ baseCode = 'boy', locations = [], onComplete, onCancel }) {
  const { lang, isRtl, t } = useLocale();
  const nav = useNavigate();
  const canvasRef = useRef(null);
  const [pickedId, setPickedId] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [hoveredBook, setHoveredBook] = useState(null);

  const stateRef = useRef({
    hover: null,
    selected: null,
    flyProgress: 0,
    flyFrom: null,
    hitRects: [],
    mouse: { x: -1, y: -1 },
  });

  /* keep latest locations for the loop */
  const locationsRef = useRef(locations);
  useEffect(() => { locationsRef.current = locations; }, [locations]);

  /* ---------------- canvas loop ---------------- */
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    let raf = 0, ct = 0;
    let W = 0, H = 0, dpr = 1;

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = cvs.getBoundingClientRect();
      W = r.width; H = r.height;
      cvs.width = Math.floor(W * dpr);
      cvs.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const srng = mulberry32(0xABCD);

    function frame() {
      ct += 0.016;
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H * 0.52;
      const books = locationsRef.current;

      /* ---------- backdrop ---------- */
      const bg = ctx.createRadialGradient(cx, cy * 0.9, 0, cx, cy * 0.9, Math.max(W, H) * 0.9);
      bg.addColorStop(0, UI.bg3);
      bg.addColorStop(0.5, UI.bg1);
      bg.addColorStop(1, UI.bg0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      for (let i = 0; i < 90; i++) {
        const sx = srng() * W;
        const sy = srng() * H;
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(ct * 1.6 + i * 2.7));
        ctx.globalAlpha = 0.5 * tw;
        ctx.fillStyle = '#FFF6E0';
        ctx.fillRect(sx, sy, 1, 1);
      }
      ctx.restore();

      /* ---------- orbit ring ---------- */
      const count = Math.max(books.length, 1);
      const rx = (0.30 + Math.min(count, 10) * 0.018) * Math.min(W, H);
      const ry = rx * 0.42;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.strokeStyle = 'rgba(232,200,122,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      /* ---------- centre dais ---------- */
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const dais = ctx.createRadialGradient(cx, cy + 60, 0, cx, cy + 60, 160);
      dais.addColorStop(0, 'rgba(232,200,122,0.22)');
      dais.addColorStop(1, 'rgba(232,200,122,0)');
      ctx.fillStyle = dais;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 60, 160, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      /* ---------- orbiting books ---------- */
      const hits = [];
      const selectedId = stateRef.current.selected;

      books.forEach((book, idx) => {
        const ang = ct * 0.30 + (idx / count) * Math.PI * 2;
        const mx = cx + Math.cos(ang) * rx;
        const my = cy + Math.sin(ang) * ry;

        let x = mx, y = my, sc = 1, rot = 0;
        if (selectedId === book.id) {
          const p = Math.min(1, stateRef.current.flyProgress);
          const e = 1 - Math.pow(1 - p, 3);
          const tx = cx + 40;
          const ty = cy - 8;
          const fx = stateRef.current.flyFrom ? stateRef.current.flyFrom.x : mx;
          const fy = stateRef.current.flyFrom ? stateRef.current.flyFrom.y : my;
          x = fx + (tx - fx) * e;
          y = fy + (ty - fy) * e - Math.sin(p * Math.PI) * 60;
          sc = 1 + e * 0.55;
          rot = e * 3.5;
        }

        const hot = stateRef.current.hover === book.id ? 1 : 0;
        drawBookCrystal(ctx, x, y, sc, book, ct, hot, rot);

        hits.push({ id: book.id, x, y, r: 26 * sc });
      });
      stateRef.current.hitRects = hits;

      /* ---------- rider ---------- */
      ctx.save();
      ctx.translate(cx, cy + 60);
      const s = Math.min(W, H) / 200 * 1.15;
      ctx.scale(s, s);

      const rr = 80;
      const ag = ctx.createRadialGradient(0, -30, 0, 0, -30, rr);
      ag.addColorStop(0, 'rgba(232,200,122,0.30)');
      ag.addColorStop(0.5, 'rgba(232,200,122,0.10)');
      ag.addColorStop(1, 'rgba(232,200,122,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, -30, rr, 0, Math.PI * 2);
      ctx.fill();

      const trail = [];
      for (let i = 0; i < 8; i++) {
        trail.push({ x: -16 - i * 2, y: 4 + Math.sin(ct + i * 0.4) * 2 });
      }

      drawCharacter(
        ctx, 0, 0, ct, 0, 0.08, trail,
        {
          code: baseCode,
          style: 'broomrider',
          variant: (() => { try { return localStorage.getItem('adventure_rider'); } catch { return null; } })()
                   || (baseCode === 'girl' ? 'scholar' : 'seeker'),
          skin: baseCode === 'girl' ? '#F4CBA4' : '#EFC098',
        },
        null, null, null, null
      );
      ctx.restore();

      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    /* ---------------- pointer ---------------- */
    function pos(e) {
      const r = cvs.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function onMove(e) {
      const p = pos(e);
      stateRef.current.mouse = p;
      let h = null;
      for (const hit of stateRef.current.hitRects) {
        if (Math.hypot(p.x - hit.x, p.y - hit.y) < hit.r) { h = hit.id; break; }
      }
      if (h !== stateRef.current.hover) {
        stateRef.current.hover = h;
        const found = h ? locationsRef.current.find(b => b.id === h) : null;
        setHoveredBook(found || null);
      }
      cvs.style.cursor = h ? 'pointer' : 'default';
    }
    function onClick(e) {
      if (stateRef.current.selected) return;
      const p = pos(e);
      for (const hit of stateRef.current.hitRects) {
        if (Math.hypot(p.x - hit.x, p.y - hit.y) < hit.r) {
          stateRef.current.selected = hit.id;
          stateRef.current.flyFrom = { x: hit.x, y: hit.y };
          stateRef.current.flyProgress = 0;
          setPickedId(hit.id);
          const start = performance.now();
          function tick(now) {
            const t = Math.min(1, (now - start) / 780);
            stateRef.current.flyProgress = t;
            if (t < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
          return;
        }
      }
    }
    cvs.addEventListener('pointermove', onMove);
    cvs.addEventListener('pointerdown', onClick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      cvs.removeEventListener('pointermove', onMove);
      cvs.removeEventListener('pointerdown', onClick);
    };
  }, [baseCode]);

  const enter = useCallback(() => {
    if (!pickedId || confirmed) return;
    setConfirmed(true);
    storeMaterial(pickedId);
    setTimeout(() => {
      // Stay in the canvas world — the parent re-fetches the road for the
      // new book. No navigation. (Previously this forced /adventure/book/:id
      // which kicked the student out to the BookMap page.)
      onComplete?.(pickedId);
    }, 380);
  }, [pickedId, confirmed, onComplete]);

  const pickedBook = locations.find(b => b.id === pickedId);
  const displayBook = pickedBook || hoveredBook;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 60,
      background: UI.bg0,
      overflow: 'hidden',
      opacity: confirmed ? 0 : 1,
      transition: 'opacity 0.55s cubic-bezier(0.4,0,0.2,1)',
      pointerEvents: confirmed ? 'none' : 'auto',
    }}>
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none' }}
      />

      {/* cancel — returns to the previously chosen book */}
      {onCancel && !confirmed && (
        <button
          onClick={onCancel}
          title={t('adv.cancel')}
          style={{
            position: 'absolute',
            top: 24,
            right: isRtl ? 'auto' : 24,
            left: isRtl ? 24 : 'auto',
            width: 44, height: 44, borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
            border: `1px solid ${UI.goldDim}`,
            color: UI.goldLit, fontSize: 22, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 10, fontFamily: UI.serif,
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(232,200,122,0.18)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
        >×</button>
      )}

      {/* title */}
      <div style={{
        position: 'absolute', top: 48, left: 0, right: 0,
        textAlign: 'center', pointerEvents: 'none',
      }}>
        {lang === 'ar' ? (
          <h1 style={{
            fontFamily: UI.arabic, fontSize: 46, fontWeight: 600,
            letterSpacing: 1, color: UI.goldLit, margin: 0,
            direction: 'rtl',
            textShadow: '0 0 60px rgba(232,200,122,0.40)',
          }}>اختر جوهرتك</h1>
        ) : (
          <h1 style={{
            fontFamily: UI.serif, fontSize: 46, fontWeight: 600,
            letterSpacing: 3, color: UI.goldLit, margin: 0,
            textShadow: '0 0 60px rgba(232,200,122,0.40)',
          }}>{t('adv.chooseFocus')}</h1>
        )}

        {/* dynamic line — shows hover or pick */}
        <p style={{
          fontFamily: UI.sans, fontSize: 12, letterSpacing: 2,
          textTransform: 'uppercase', color: UI.goldDim,
          margin: '18px 0 0', minHeight: '1.6em',
          transition: 'opacity 0.2s',
        }}>
          {displayBook
            ? `${displayBook.title_en || ''}${pickedId ? ' · ' : ''}${pickedId ? (displayBook.title_ar || '') : ''}`
            : uiText("A gem orbits the rider. Choose one.")}
        </p>
      </div>

      {/* enter */}
      <div style={{
        position: 'absolute', bottom: 56, left: 0, right: 0,
        textAlign: 'center',
      }}>
        <button
          onClick={enter}
          disabled={!pickedId}
          style={{
            fontFamily: UI.sans,
            fontSize: 13,
            letterSpacing: 2.6,
            textTransform: 'uppercase',
            fontWeight: 700,
            padding: '16px 46px',
            borderRadius: 999,
            cursor: pickedId ? 'pointer' : 'not-allowed',
            transition: 'all 0.35s cubic-bezier(0.2,0.9,0.3,1.2)',
            background: pickedId
              ? `linear-gradient(135deg, ${UI.goldLit}, #C4765A)`
              : 'rgba(232,200,122,0.06)',
            color: pickedId ? UI.ink : UI.goldDim,
            border: pickedId
              ? '1px solid rgba(255,240,210,0.5)'
              : '1px solid rgba(232,200,122,0.18)',
            boxShadow: pickedId
              ? '0 10px 44px rgba(232,200,122,0.45), 0 0 0 7px rgba(232,200,122,0.06)'
              : 'none',
            transform: pickedId ? 'translateY(-2px)' : 'none',
          }}
        >
          {pickedId ? t('adv.enterAtlas') : t('adv.pickGem')}
        </button>
      </div>
    </div>
  );
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
