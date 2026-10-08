// RiderSprite.jsx — the student's broomrider, at any size.
// One component so the sprite is identical everywhere it appears.

import { useEffect, useRef } from 'react';
import { drawCharacter } from './engine/index.js';

const RIDER_KEY = 'adventure_rider';

export function storedRider(baseCode) {
  let v = null;
  try { v = localStorage.getItem(RIDER_KEY); } catch (e) { v = null; }
  if (v) return v;
  return baseCode === 'girl' ? 'scholar' : 'seeker';
}

export default function RiderSprite({
  code = 'boy',
  variant,
  hair = null,
  top = null,
  width = 150,
  height = 96,
  scale = 1,
  speed = 0.45,
  title,
}) {
  const ref = useRef(null);
  const v = variant || storedRider(code);

  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.floor(width * dpr);
    cvs.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const base = {
      code,
      style: 'broomrider',
      variant: v,
      skin: code === 'girl' ? '#F4CBA4' : '#EFC098',
    };

    const trail = [];
    let t = 0, raf = 0, last = performance.now();
    const reduce =
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += reduce ? 0 : dt;

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(width * 0.46, height * 0.74);
      ctx.scale(scale, scale);

      if (!reduce) {
        trail.unshift({ x: -34, y: 4 });
        if (trail.length > 12) trail.pop();
        for (let i = 0; i < trail.length; i++) trail[i].x -= 1.1;
      }

      drawCharacter(ctx, 0, 0, t, 0, speed, trail, base, hair, top, null, null);
      ctx.restore();
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [code, v, hair, top, width, height, scale, speed]);

  return (
    <canvas
      ref={ref}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      style={{ width, height, display: 'block', pointerEvents: 'none' }}
    />
  );
}
