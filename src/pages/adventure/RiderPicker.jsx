// RiderPicker.jsx — three visual cards, one per broomrider archetype.
// Reads BROOMRIDER_VARIANTS, so adding a fourth rider to broomrider.js
// automatically adds a fourth card — no edits needed here.

import { useEffect, useRef } from 'react';
import { BROOMRIDER_VARIANTS } from './engine/broomrider.js';
import { drawCharacter } from './engine/character.js';

const RIDERS = Object.values(BROOMRIDER_VARIANTS);

export const RIDER_STORAGE_KEY = 'adventure_rider';

export function readStoredRider(fallback = 'seeker') {
  try {
    const v = localStorage.getItem(RIDER_STORAGE_KEY);
    return RIDERS.some((r) => r.id === v) ? v : fallback;
  } catch {
    return fallback;
  }
}

export function storeRider(id) {
  try { localStorage.setItem(RIDER_STORAGE_KEY, id); } catch { /* private mode */ }
}

/* ------------------------------------------------------------------ */
/* Small animated card                                                 */
/* ------------------------------------------------------------------ */
function RiderCard({ rider, selected, onClick }) {
  const ref = useRef(null);

  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const base = { code: 'boy', style: 'broomrider', variant: rider.id };
    let ct = 0;
    let raf = 0;

    function draw() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cvs.clientWidth;
      const H = cvs.clientHeight;
      if (cvs.width !== W * dpr || cvs.height !== H * dpr) {
        cvs.width = W * dpr;
        cvs.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ct += 0.016;
      ctx.clearRect(0, 0, W, H);

      // subtle backdrop
      const bg = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.7);
      bg.addColorStop(0, selected ? 'rgba(232,200,122,0.22)' : 'rgba(120,90,200,0.14)');
      bg.addColorStop(1, 'rgba(10,8,26,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // fit the rider to ~90% of card height
      const scale = (H * 0.95) / 90;
      ctx.save();
      ctx.translate(W / 2, H * 0.84);
      ctx.scale(scale, scale);
      drawCharacter(ctx, 0, 0, ct, 0, 0.2, [], base, null, null, null, null);
      ctx.restore();

      raf = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(raf);
  }, [rider.id, selected]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={rider.label}
      style={{
        position: 'relative',
        aspectRatio: '1 / 1',
        padding: 0,
        borderRadius: 14,
        overflow: 'hidden',
        cursor: 'pointer',
        background: selected ? 'rgba(232,200,122,0.14)' : 'rgba(12,14,30,0.55)',
        border: '2px solid ' + (selected ? 'rgba(232,200,122,0.95)' : 'rgba(232,200,122,0.22)'),
        boxShadow: selected ? '0 8px 30px rgba(232,200,122,0.25)' : 'none',
        transition: 'all 0.2s',
      }}
    >
      <canvas
        ref={ref}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
      {selected && (
        <span
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: 'linear-gradient(135deg,#E8A05C,#C4765A)',
            color: '#1a1208',
            fontSize: 11,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 10px rgba(0,0,0,0.4)',
          }}
        >
          ✓
        </span>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Public component                                                    */
/* ------------------------------------------------------------------ */
export default function RiderPicker({ value, onChange, label = 'Character' }) {
  return (
    <div>
      {label && (
        <div
          style={{
            fontSize: 11,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: 'rgba(240,228,200,0.4)',
            fontFamily: '"Inter", system-ui, sans-serif',
            marginBottom: 8,
          }}
        >
          {label}
        </div>
      )}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 10,
        }}
      >
        {RIDERS.map((r) => (
          <RiderCard
            key={r.id}
            rider={r}
            selected={value === r.id}
            onClick={() => onChange(r.id)}
          />
        ))}
      </div>
    </div>
  );
}
