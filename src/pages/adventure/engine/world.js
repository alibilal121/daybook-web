// engine/world.js — geometry + morning sky scatter for the archive.
//
// Returns the book layout plus two parallax populations for the sunrise
// sky: `clouds` (cumulus, drifting) and `flocks` (birds in loose Vs).
//
// Both carry a `depth` in 0..1 that drives everything else — size, height
// in the sky, drift speed and opacity all derive from it, so a cloud that
// looks far away also behaves far away.

import { mulberry32, hexToRgb } from './math.js';

export function buildWorld(locations, progress) {
  const SPACING = 780;
  const width = Math.max(2400, SPACING * locations.length + 1200);
  const unlocked = new Set(progress?.unlocked_location_ids || []);
  const currentId = progress?.current_location_id;

  const books = locations.map((loc, i) => {
    const x = 500 + i * SPACING + Math.sin(i * 1.1) * 90;
    const y = Math.sin(i * 0.72) * 160 + (i % 2 ? 70 : -70);
    return {
      loc, i, x, y, bob: i * 1.37,
      glow: 0, hot: false, sx: 0, sy: 0, sscale: 1, onScreen: false,
      locked: unlocked.size > 0 && !unlocked.has(loc.id),
      current: loc.id === currentId,
      accent: hexToRgb(loc.accent_color || '#B8862F'),
    };
  });

  const rng = mulberry32(0xC0FFEE);

  return {
    width,
    books,
    clouds: buildClouds(rng),
    flocks: buildFlocks(rng),
    // The night scene's populations. Kept as empty arrays so anything that
    // still reaches for them renders nothing instead of throwing.
    starsFar: [], starsMid: [], starsNear: [], nebula: [],
  };
}

/* ---------------------------------------------------------------------
   CLOUDS
   A cumulus reads as cumulus because of a flat bottom and a lumpy crown.
   Randomising every lobe in a circle just makes a blob, so the base row
   and the crown are generated separately.
   ------------------------------------------------------------------ */
function buildClouds(rng) {
  const COUNT = 18;
  const clouds = [];

  for (let i = 0; i < COUNT; i++) {
    const depth = rng();                       // 0 = far and high, 1 = near and low
    const r = 20 + depth * 34;                 // lobe unit radius
    const lobes = [];

    // base row — sits on a shared baseline
    const baseN = 3 + ((rng() * 3) | 0);
    let cursor = -(baseN - 1) * r * 0.42;
    for (let k = 0; k < baseN; k++) {
      const edge = Math.abs(k - (baseN - 1) / 2) / Math.max(1, (baseN - 1) / 2);
      lobes.push({
        dx: cursor,
        dy: rng() * r * 0.10,
        r: r * (1.02 - edge * 0.34) * (0.9 + rng() * 0.2),
      });
      cursor += r * (0.62 + rng() * 0.26);
    }

    // crown — smaller, higher, clustered toward the middle
    const topN = 2 + ((rng() * 2) | 0);
    for (let k = 0; k < topN; k++) {
      lobes.push({
        dx: (rng() - 0.5) * r * 1.7,
        dy: -r * (0.40 + rng() * 0.44),
        r: r * (0.48 + rng() * 0.32),
      });
    }

    clouds.push({
      depth,
      x: rng() * 3000,
      y: depth * 900,                          // renderer maps 0..900 down the sky
      r: r * 1.7,                              // extent, drives the shadow ramp
      speed: 0.05 + depth * 0.26,              // renderer multiplies by 18
      a: 0.26 + depth * 0.46,
      tone: rng() < 0.5 ? 'white' : 'warm',
      lobes,
    });
  }

  // far clouds first, so near ones overlap them
  clouds.sort((a, b) => a.depth - b.depth);
  return clouds;
}

/* ---------------------------------------------------------------------
   BIRDS
   Loose V formations. The leader takes the point and the ranks trail back,
   alternating sides — birds in a line read as a dotted stroke, not a flock.
   ------------------------------------------------------------------ */
function buildFlocks(rng) {
  const COUNT = 6;
  const flocks = [];

  for (let i = 0; i < COUNT; i++) {
    const depth = rng();
    const n = 4 + ((rng() * 7) | 0);
    const spread = 16 + rng() * 12;
    const birds = [];

    for (let k = 0; k < n; k++) {
      const rank = Math.ceil(k / 2);
      const side = k === 0 ? 0 : (k % 2 === 1 ? -1 : 1);
      birds.push({
        dx: -rank * spread * (1.0 + rng() * 0.3),
        dy: side * rank * spread * 0.52 + (rng() - 0.5) * 6,
        phase: rng() * Math.PI * 2,
        // flap rate: below ~6 it reads as hovering, above ~14 as a blur
        speed: 7 + rng() * 5,
        scale: (0.5 + depth * 0.8) * (0.88 + rng() * 0.24),
      });
    }

    flocks.push({
      depth,
      x: rng() * 2200,
      y: depth * 900,
      speed: 14 + depth * 44,
      birds,
    });
  }

  flocks.sort((a, b) => a.depth - b.depth);
  return flocks;
}