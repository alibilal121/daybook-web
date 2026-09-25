// SkyBackdrop.jsx — theme-reactive backdrop.
// Light: pale blue sky, clouds, birds.
// Dark:  deep navy sky, twinkling stars, no sun.

import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import {
  PAL as PAL_LIGHT,
  PAL_DARK,
  buildWorld,
  drawSky,
  drawClouds,
  drawBirds,
  drawStars,
} from './engine/index.js';

export default function SkyBackdrop({ dim = 0, blur = 0 }) {
  const ref = useRef(null);
  const themeCtx = useTheme();
  const themeMode = themeCtx?.mode || 'system';

  const computeDark = () => {
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  };
  const [isDark, setIsDark] = useState(computeDark);

  useEffect(() => {
    setIsDark(computeDark());
    if (themeMode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setIsDark(computeDark());
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [themeMode]);

  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const c2d = cvs.getContext('2d');

    const { clouds, flocks } = buildWorld([], null);
    const far = flocks.filter(f => f.depth < 0.5);
    const near = flocks.filter(f => f.depth >= 0.5);

    let w = 0, h = 0, dpr = 1, raf = 0;
    let t = 0, last = performance.now();
    const reduce =
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = cvs.getBoundingClientRect();
      w = r.width; h = r.height;
      cvs.width = Math.floor(w * dpr);
      cvs.height = Math.floor(h * dpr);
      c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const cam = { x: 0, y: 0 };
    const PAL = isDark ? PAL_DARK : PAL_LIGHT;

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce) t += dt;

      drawSky(c2d, w, h, cam, t, PAL);
      if (isDark) {
        drawStars(c2d, w, h, cam, t);
      } else {
        drawClouds(c2d, w, h, cam, t, clouds);
        drawBirds(c2d, w, h, cam, t, far);
        drawBirds(c2d, w, h, cam, t, near);
      }

      const vg = c2d.createRadialGradient(
        w / 2, h * 0.46, Math.min(w, h) * 0.34,
        w / 2, h * 0.46, Math.max(w, h) * 0.82
      );
      if (isDark) {
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(0.62, 'rgba(0,0,0,0.18)');
        vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      } else {
        vg.addColorStop(0, 'rgba(120,82,36,0)');
        vg.addColorStop(0.62, 'rgba(120,82,36,0.08)');
        vg.addColorStop(1, 'rgba(108,70,28,0.34)');
      }
      c2d.fillStyle = vg;
      c2d.fillRect(0, 0, w, h);

      if (dim > 0) {
        c2d.fillStyle = isDark
          ? `rgba(8, 10, 30, ${dim * 0.6})`
          : `rgba(250, 240, 220, ${dim})`;
        c2d.fillRect(0, 0, w, h);
      }
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [dim, isDark]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        zIndex: 0,
        pointerEvents: 'none',
        filter: blur ? `blur(${blur}px)` : 'none',
      }}
    />
  );
}
