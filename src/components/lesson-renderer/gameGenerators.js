// gameGenerators.js — pure puzzle builders (no React).
import { rng, isRTL, normLetter } from './gameKit';

const EN_FILL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const AR_FILL = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split(' ');
const letters = (w) => Array.from(String(w || '').replace(/\s+/g, '').toLocaleUpperCase());

export function buildWordSearch(words, size = 10, seed = 1, allowReverse = false) {
  const list = (Array.isArray(words) ? words : []).map((w, wi) => ({ wi, word: String(w || '').trim(), L: letters(w) })).filter((w) => w.L.length >= 2);
  const rtl = isRTL(list.map((w) => w.word).join(''));
  const longest = list.reduce((m, w) => Math.max(m, w.L.length), 0);
  let N = Math.max(5, Math.min(16, Math.round(Number(size) || 10)), Math.min(longest, 16));
  const dirs = [[0, 1], [1, 0], [1, 1]];
  if (allowReverse) dirs.push([0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]);
  let best = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const r = rng(seed + attempt * 7919);
    const grid = Array.from({ length: N }, () => Array(N).fill(null));
    const placed = []; const missing = [];
    const order = list.slice().sort((a, b) => b.L.length - a.L.length);
    for (const w of order) {
      let ok = false;
      if (w.L.length <= N) {
        for (let t = 0; t < 400 && !ok; t++) {
          const [dr, dc] = dirs[Math.floor(r() * dirs.length)];
          const r0 = Math.floor(r() * N); const c0 = Math.floor(r() * N);
          const r1 = r0 + dr * (w.L.length - 1); const c1 = c0 + dc * (w.L.length - 1);
          if (r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
          let fits = true;
          for (let k = 0; k < w.L.length; k++) {
            const cell = grid[r0 + dr * k][c0 + dc * k];
            if (cell !== null && cell !== w.L[k]) { fits = false; break; }
          }
          if (!fits) continue;
          const cells = [];
          for (let k = 0; k < w.L.length; k++) { grid[r0 + dr * k][c0 + dc * k] = w.L[k]; cells.push([r0 + dr * k, c0 + dc * k]); }
          placed.push({ wi: w.wi, word: w.word, cells, key: cells.map((c) => c.join(',')).join('|') });
          ok = true;
        }
      }
      if (!ok) missing.push(w.word);
    }
    const fill = rtl ? AR_FILL : EN_FILL;
    const own = [...new Set(list.flatMap((w) => w.L))];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (grid[i][j] === null) grid[i][j] = (own.length && r() < 0.35) ? own[Math.floor(r() * own.length)] : fill[Math.floor(r() * fill.length)];
    placed.sort((a, b) => a.wi - b.wi);
    best = { N, grid, placed, missing, rtl };
    if (!missing.length) break;
    if (attempt % 3 === 2 && N < 16) N += 1;
  }
  return best || { N, grid: [], placed: [], missing: [], rtl };
}

export function buildCrossword(entries) {
  const list = (Array.isArray(entries) ? entries : []).map((e, i) => ({ i, clue: String((e && e.clue) || ''), raw: String((e && e.answer) || '').trim(), ans: letters(e && e.answer) })).filter((w) => w.ans.length >= 2).sort((a, b) => b.ans.length - a.ans.length || a.i - b.i);
  const rtl = isRTL(list.map((w) => w.raw).join(''));
  if (!list.length) return { rows: 0, cols: 0, cells: {}, words: [], unplaced: [], rtl };
  let best = null;
  const tries = list.length <= 2 ? 1 : 40;
  for (let t = 0; t < tries; t++) {
    let order = list;
    if (t > 0) {
      const r = rng(t * 2654435761);
      const first = list[Math.floor(r() * Math.min(3, list.length))];
      order = [first, ...shuffleWith(list.filter((w) => w !== first), r)];
    }
    const res = layoutCrossword(order);
    const area = res.rows * res.cols;
    if (!best || res.words.length > best.words.length || (res.words.length === best.words.length && area < best.area)) best = { ...res, area };
    if (best.words.length === list.length && t >= 8) break;
  }
  delete best.area;
  return { ...best, rtl };
}

function shuffleWith(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

function layoutCrossword(list) {
  const grid = new Map(); const dirsAt = new Map(); const placed = [];
  const K = (r, c) => `${r},${c}`;
  const same = (a, b) => normLetter(a) === normLetter(b);
  const bounds = { r0: 0, r1: 0, c0: 0, c1: 0 };
  const fits = (L, r, c, d) => {
    const dr = d; const dc = 1 - d; let inter = 0;
    if (grid.has(K(r - dr, c - dc)) || grid.has(K(r + dr * L.length, c + dc * L.length))) return -1;
    for (let k = 0; k < L.length; k++) {
      const rr = r + dr * k; const cc = c + dc * k; const ex = grid.get(K(rr, cc));
      if (ex !== undefined) { if (!same(ex, L[k]) || dirsAt.get(K(rr, cc)).has(d)) return -1; inter++; }
      else if (grid.has(K(rr + dc, cc + dr)) || grid.has(K(rr - dc, cc - dr))) return -1;
    }
    return inter;
  };
  const place = (w, r, c, d) => {
    const dr = d; const dc = 1 - d;
    for (let k = 0; k < w.ans.length; k++) { const key = K(r + dr * k, c + dc * k); if (!grid.has(key)) { grid.set(key, w.ans[k]); dirsAt.set(key, new Set()); } dirsAt.get(key).add(d); }
    bounds.r0 = Math.min(bounds.r0, r); bounds.c0 = Math.min(bounds.c0, c);
    bounds.r1 = Math.max(bounds.r1, r + dr * (w.ans.length - 1));
    bounds.c1 = Math.max(bounds.c1, c + dc * (w.ans.length - 1));
    placed.push({ ...w, r, c, d });
  };
  const pending = list.slice();
  if (pending.length) place(pending.shift(), 0, 0, 0);
  let progress = true;
  while (pending.length && progress) {
    progress = false;
    for (let pi = 0; pi < pending.length; pi++) {
      const w = pending[pi]; let bestP = null;
      for (let k = 0; k < w.ans.length; k++) {
        for (const [key, letter] of grid) {
          if (!same(letter, w.ans[k])) continue;
          const [r, c] = key.split(',').map(Number);
          for (const d of [0, 1]) {
            if (dirsAt.get(key).has(d)) continue;
            const sr = r - d * k; const sc = c - (1 - d) * k;
            const inter = fits(w.ans, sr, sc, d);
            if (inter <= 0) continue;
            const er = sr + d * (w.ans.length - 1); const ec = sc + (1 - d) * (w.ans.length - 1);
            const h = Math.max(bounds.r1, er) - Math.min(bounds.r0, sr) + 1;
            const wd = Math.max(bounds.c1, ec) - Math.min(bounds.c0, sc) + 1;
            const score = inter * 100 - Math.max(h, wd) * 4 - h * wd * 0.1 + (d === 1 ? 1 : 0);
            if (!bestP || score > bestP.score) bestP = { r: sr, c: sc, d, score };
          }
        }
      }
      if (bestP) { place(w, bestP.r, bestP.c, bestP.d); pending.splice(pi, 1); pi -= 1; progress = true; }
    }
  }
  const rows = placed.length ? bounds.r1 - bounds.r0 + 1 : 0;
  const cols = placed.length ? bounds.c1 - bounds.c0 + 1 : 0;
  const cells = {};
  for (const [key, letter] of grid) { const [r, c] = key.split(',').map(Number); cells[K(r - bounds.r0, c - bounds.c0)] = { letter, num: null }; }
  const words = placed.map((w) => ({ i: w.i, d: w.d, r: w.r - bounds.r0, c: w.c - bounds.c0, ans: w.ans, len: w.ans.length, clue: w.clue, num: 0 })).sort((a, b) => a.r - b.r || a.c - b.c || a.d - b.d);
  let n = 0; const numAt = {};
  for (const w of words) { const key = K(w.r, w.c); if (!numAt[key]) { numAt[key] = ++n; cells[key].num = n; } w.num = numAt[key]; }
  return { rows, cols, cells, words, unplaced: pending.map((w) => w.raw) };
}
