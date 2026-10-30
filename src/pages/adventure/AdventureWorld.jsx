import { uiText } from "../../lib/uiText.js";
// src/pages/adventure/AdventureWorld.jsx
// Celestial Archive — canvas world with floating book cubes.

import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useLocale } from '../../contexts/LocaleContext';

import SoundPicker from './SoundPicker.jsx';
import ChooseStage from './ChooseStage.jsx';
import { readStoredMaterial } from './engine/materials.js';
import {
  API, DRIFT_ACCEL, DRIFT_DAMP, MAX_SPEED, REACH, PAL as PAL_LIGHT, PAL_DARK,
  UI_DARK,
  UI_LIGHT,
  authHeaders, clamp, lerp, rgba, rgb,
  buildWorld, drawCharacter, drawGrimoire, drawOrnamentFrame,
  drawSky, drawClouds, drawBirds, drawStars,
  Audio,
  pickWeather, drawWeather,
} from './engine/index.js';

// Module-level fallback: sub-components outside the main component use
// PAL. The main component shadows this with a theme-reactive value.
const PAL = PAL_LIGHT;

const shadow = {
  panel: '0 24px 70px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,240,200,0.06)',
  lift:  '0 10px 34px rgba(0,0,0,0.5)',
};

function useUI() {
  const ctx = useTheme();
  const mode = ctx?.mode || 'system';
  let prefersDark = false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
  return isDark ? UI_DARK : UI_LIGHT;
}

export default function AdventureWorld() {
  const UI = useUI();
  const { lang, t } = useLocale();
  const isAr = lang === 'ar';

  // ── isDark: tracks the theme context + OS-level preference changes ──
  const themeCtx = useTheme();
  const themeMode = themeCtx?.mode || 'system';
  const [isDark, setIsDark] = useState(() => {
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  useEffect(() => {
    const compute = () => {
      if (themeMode === 'dark') return true;
      if (themeMode === 'light') return false;
      if (typeof window !== 'undefined' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      return false;
    };
    setIsDark(compute());
    if (themeMode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setIsDark(compute());
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [themeMode]);

  // Shadow the PAL import with a theme-reactive value for the whole component
  const PAL = isDark ? PAL_DARK : PAL_LIGHT;

  const h1style = { fontFamily: UI.serif, fontSize: 44, color: UI.goldLit, fontWeight: 600, letterSpacing: 2.5, marginBottom: 6, textShadow: '0 0 70px rgba(232,200,122,0.32)' };
  const h2style = { fontFamily: UI.arabic, fontSize: 18, color: UI.textDim, fontWeight: 400, direction: 'rtl' };
  const kbd = { background: 'rgba(232,200,122,0.10)', border: `1px solid ${UI.edge}`, borderRadius: 3, padding: '2px 8px', fontSize: 10, color: UI.gold, fontFamily: UI.sans, letterSpacing: 1, fontWeight: 600 };
  const pill = { background: 'transparent', border: `1px solid ${UI.edge}`, borderRadius: 999, padding: '5px 14px', fontSize: 10.5, color: UI.gold, fontFamily: UI.sans, letterSpacing: 1, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' };
  const cta = { background: `linear-gradient(135deg, ${UI.goldLit}, #C4765A)`, border: 'none', borderRadius: 999, padding: '14px 40px', color: UI.ink, fontSize: 14.5, fontWeight: 700, cursor: 'pointer', boxShadow: '0 10px 36px rgba(232,160,92,0.32)', fontFamily: UI.sans };

  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const bookPanelRef = useRef(null);
  const interactBtnRef = useRef(null);
  const detailsBtnRef = useRef(null);
  const pageTurnRef = useRef(null);
  const pageLeftRef = useRef(null);
  const pageRightRef = useRef(null);
  const joystickRef = useRef(null);
  const joystickKnobRef = useRef(null);
  const hoverRef = useRef(null);
  const stepTimeRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [needsEnrollment, setNeedsEnrollment] = useState(false);
  const [needsAvatar, setNeedsAvatar] = useState(false);
  const [avatarBases, setAvatarBases] = useState([]);
  const [bookInfo, setBookInfo] = useState({ en: '', ar: '', locked: false });
  const [soundOn, setSoundOn] = useState(true);
  const [weather] = useState(() => pickWeather());
  const [chosenMaterial, setChosenMaterial] = useState(() => readStoredMaterial());
  const [lockedHint, setLockedHint] = useState(null);
  const [heartsState, setHeartsState] = useState(null);
  const [showNoHearts, setShowNoHearts] = useState(false);
  const [subjectChoices, setSubjectChoices] = useState([]);
  const [bookUnits, setBookUnits] = useState(null);
  const [chosenGates, setChosenGates] = useState(null);
  const [soundOpen, setSoundOpen] = useState(false);
  const [arrivalUnlock, setArrivalUnlock] = useState(() => {
    try {
      if (sessionStorage.getItem('adventure:arrived-unlock')) {
        const id = sessionStorage.getItem('adventure:arrived-unlock-id');
        sessionStorage.removeItem('adventure:arrived-unlock');
        sessionStorage.removeItem('adventure:arrived-unlock-id');
        return id || true;
      }
    } catch {}
    return null;
  });
  const [cinematic, setCinematic] = useState(null);
  const beaconRef = useRef(new Set());
  const [hudStats, setHudStats] = useState({ xp: 0, gems: 0, steps: 0, unlocked: 0, total: 0 });
  const [questCount, setQuestCount] = useState(0);
  const [bagCount, setBagCount] = useState(0);
  const [prevBook, setPrevBook] = useState(null);

  const stateRef = useRef({
    locations: null, progress: null, avatar: null, quests: [],
    engine: null, nearBook: null, opening: null,
  });

  // ── One fetch, one merged subject ────────────────────────────────
  // world-tree carries every book + every gate, with server-computed
  // passed / unlocked / starred. Term 1 and Term 2 are separate books in
  // the tree, so we merge by subject_id → one cube, all gates, re-indexed.
  useEffect(() => {
    // Runs on mount too — ChooseStage needs the full subject list even
    // before a book is chosen.
    let cancelled = false;
    setChosenGates(null);
    setBookUnits(null);
    stateRef.current.chosenGates = null;
    (async () => {
      try {
        const res = await fetch(`${API}/adventure/world-tree`, { headers: authHeaders() });
        if (!res.ok) throw new Error(`tree: ${res.status}`);
        const tree = await res.json();
        if (cancelled) return;

        const books = Array.isArray(tree.books) ? tree.books : [];
        const bySubject = new Map();
        for (const b of books) {
          const key = b.subject_id || b.subject_name_en || b.id;
          if (!bySubject.has(key)) bySubject.set(key, {
            id: key,
            title_en: b.subject_name_en || b.title_en,
            title_ar: b.subject_name_ar || b.title_ar,
            color: b.subject_color || b.accent_color || '#3B82F6',
            books: [], units: [], gates: [], currentGateId: null,
          });
          const s = bySubject.get(key);
          s.books.push(b);
          for (const u of (b.units || [])) s.units.push(u);
          for (const g of (b.gates || [])) s.gates.push(g);
          if (!s.currentGateId && b.currentGateId) s.currentGateId = b.currentGateId;
        }

        // Match chosenMaterial — could be a subject id OR a book id.
        // Null when nothing is chosen yet — ChooseStage still runs off
        // subjectChoices above.
        let merged = chosenMaterial ? bySubject.get(chosenMaterial) : null;
        if (chosenMaterial && !merged) {
          const book = books.find(b => b.id === chosenMaterial);
          if (book) merged = {
            id: book.id, title_en: book.title_en, title_ar: book.title_ar,
            color: book.subject_color || book.accent_color,
            books: [book], units: book.units || [], gates: book.gates || [],
            currentGateId: book.currentGateId,
          };
        }
        // Build the book picker even on a student's FIRST visit, before a
        // subject is chosen. Previously this block ran after an early return
        // and ChooseStage never received the subjects from world-tree.
        const allSubjects = Array.from(bySubject.values());
        try {
          // Every enrolled book shows. Books with no published lessons
          // appear closed (locked) so the student still sees the full
          // set of books they're expected to work through.
          const picks = allSubjects.map(s => ({
            id: s.id,
            title_en: s.title_en,
            title_ar: s.title_ar,
            accent_color: s.color,
            locked: s.gates.length === 0,
            gate_count: s.gates.length,
          }));
          if (!cancelled) setSubjectChoices(picks);
        } catch (e) { /* noop */ }
        if (!merged) {
          setBookUnits({ units: [] });
          setChosenGates(null);
          if (chosenMaterial && !cancelled) {
            // A previously saved subject/book can disappear when the student
            // changes grade. Let them choose a valid book instead of leaving
            // the atlas with an empty canvas forever.
            try { localStorage.removeItem('adventure_material'); } catch {}
            setChosenMaterial(null);
          }
          return;
        }
        // Re-index all gates 1..N across the merged list, AND re-derive
        // "unlocked" for the WHOLE merged sequence. Term 1 and Term 2 each
        // arrived with their own gate 1 marked unlocked; concatenated, only
        // the first gate of the whole subject should be open, and each next
        // gate unlocks only when the previous is passed.
        merged.gates = merged.gates.map((g, i) => {
          const prevPassed = i === 0 ? true : merged.gates[i - 1].passed;
          // The server may have blocked this gate by the cross-book wave
          // rule (blockedBy.type === 'cross_book_wave'). Its verdict wins —
          // a sequential-pass check on the client would otherwise let the
          // student skip the wave requirement.
          const crossBlocked = !!(g.blockedBy && g.blockedBy.type === 'cross_book_wave');
          const unlocked = crossBlocked ? false : prevPassed;
          return {
            ...g,
            index: i + 1,
            unlocked,
            blockedBy: unlocked ? null : (crossBlocked ? g.blockedBy : {
              type: 'same_book_previous',
              lesson_id: merged.gates[i - 1].lesson_id,
              title_en: merged.gates[i - 1].title_en,
              title_ar: merged.gates[i - 1].title_ar,
            }),
          };
        });

        // Current gate = first unlocked-not-passed in the re-derived list
        const cur = merged.gates.find(g => !g.passed && g.unlocked);
        if (cur) merged.currentGateId = cur.lesson_id;

        // Feed the cube renderer one unified "unit" for the whole subject
        setBookUnits({
          units: [{
            id: merged.id,
            code: merged.id,
            title_en: merged.title_en,
            title_ar: merged.title_ar,
            lesson_count: merged.gates.length,
            completed_count: merged.gates.filter(g => g.passed).length,
            locked: false,
            current: true,
            lessons: [],
          }],
          accent_color: merged.color,
          subject_code: merged.id,
          _isMerged: true,
        });

        // Feed the orbit renderer the full gate list + current gate
        setChosenGates({
          book: { id: merged.id, subject_id: merged.id },
          gates: merged.gates,
          currentGateId: merged.currentGateId,
        });
      } catch (e) {
        console.warn('[world-tree]', e.message);
        if (!cancelled) { setBookUnits({ units: [] }); setChosenGates(null); }
      }
    })();
    return () => { cancelled = true; };
  }, [chosenMaterial]);

  useEffect(() => {
    if (!arrivalUnlock) return;
    const tm = setTimeout(() => setArrivalUnlock(null), 4200);
    return () => clearTimeout(tm);
  }, [arrivalUnlock]);

  useEffect(() => {
    if (!arrivalUnlock || arrivalUnlock === true) return;
    const book = (stateRef.current.locations || []).find(l => l.id === arrivalUnlock);
    if (!book) return;
    try { Audio.unlock(); } catch {}
    setCinematic({ book });
  }, [arrivalUnlock]);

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
      stateRef.current.quests = Array.isArray(quests) ? quests : [];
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
          { id: 'base-girl', code: 'girl', title_en: 'Girl', title_ar: 'بنت' },
        ];
        setAvatarBases(bases);
        setNeedsAvatar(true);
        return;
      }
    } catch (e) {
      console.error('[Adventure]', e);
      setError(e.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Hearts — shared with the school flow via heartsService.
  const fetchHearts = useCallback(async () => {
    try {
      const r = await fetch(`${API}/adventure/hearts`, { headers: authHeaders() });
      if (!r.ok) return null;
      const d = await r.json();
      setHeartsState(d);
      return d;
    } catch { return null; }
  }, []);

  useEffect(() => { fetchHearts(); }, [fetchHearts]);

  // If blocked, poll every 30s so the countdown reflects real regen
  useEffect(() => {
    if (!showNoHearts) return;
    const iv = setInterval(fetchHearts, 30000);
    return () => clearInterval(iv);
  }, [showNoHearts, fetchHearts]);

  // Auto-dismiss the locked-gate hint after 3.2s
  useEffect(() => {
    if (!lockedHint) return;
    const tm = setTimeout(() => setLockedHint(null), 3200);
    return () => clearTimeout(tm);
  }, [lockedHint]);
  useEffect(() => { stateRef.current.chosenGates = chosenGates; }, [chosenGates]);

  const changeBook = useCallback(() => {
    setPrevBook(chosenMaterial);
    setChosenMaterial(null);
    setBookUnits(null);
  }, [chosenMaterial]);

  const cancelChangeBook = useCallback(() => {
    if (prevBook) { setChosenMaterial(prevBook); setPrevBook(null); }
  }, [prevBook]);

  const selectAvatar = useCallback(async (code, id) => {
    Audio.init(); Audio.select();
    try {
      await fetch(`${API}/adventure/avatars/select`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ base_id: id || code, base_code: code }),
      });
      stateRef.current.avatar = { ...(stateRef.current.avatar || {}), base_code: code };
      setNeedsAvatar(false);
      setLoading(false);
    } catch (e) { setError(uiText("Could not save your choice.")); }
  }, []);

  useEffect(() => {
    if (loading || error || needsEnrollment || needsAvatar || !chosenMaterial) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const locations = stateRef.current.locations;
    const progress = stateRef.current.progress;
    const avatar = stateRef.current.avatar;
    if (!locations || !locations.length) return;
    // Wait for the tree payload so we can start the rider on the current
    // gate instead of falling back to the cube position.
    if (chosenMaterial && !stateRef.current.chosenGates) return;
    if (chosenMaterial && !bookUnits) return;

    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1;
    const world = (() => {
      if (bookUnits && bookUnits.units && bookUnits.units.length > 0) {
        const nodes = bookUnits.units.map(u => ({
          id: u.id, code: u.code, title_ar: u.title_ar, title_en: u.title_en,
          accent_color: bookUnits.accent_color || '#3B82F6',
          grade_id: '', subject_id: '',
          subject_code: bookUnits.subject_code || '',
          _isUnit: true,
          _lessonCount: u.lesson_count,
          _completedCount: u.completed_count,
          _firstLessonId: (u.lessons && u.lessons[0] && u.lessons[0].id) || null,
        }));
        const fakeProgress = {
          unlocked_location_ids: bookUnits.units.filter(u => !u.locked).map(u => u.id),
          current_location_id: (bookUnits.units.find(u => u.current) || {}).id || null,
          steps_within_segment: 0,
        };
        return buildWorld(nodes, fakeProgress);
      }
      const focus = locations.filter(l => l.id === chosenMaterial);
      return buildWorld(focus.length ? focus : locations, progress);
    })();
    const flocksFar = world.flocks.filter(f => f.depth < 0.5);
    const flocksNear = world.flocks.filter(f => f.depth >= 0.5);

    const storedRider = (() => { try { return localStorage.getItem('adventure_rider'); } catch { return null; } })();
    const defaultRider = avatar.base_code === 'girl' ? 'scholar' : 'seeker';
    const baseStyle = {
      code: avatar.base_code || 'boy',
      style: 'broomrider',
      variant: storedRider || defaultRider,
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
    // Rider starts on the chosen book's cube, standing just under the
    // innermost gate ring so the student lands looking at their next step.
    const targetBook =
      world.books.find(b => b.loc.id === chosenMaterial) ||
      world.books.find(b => b.loc.subject_id === chosenMaterial) ||
      world.books.find(b => b.current) ||
      world.books[0];
    // Start the rider on the current gate so the journey opens on their
    // next step, with passed gates behind and locked gates ahead.
    const SPACING_   = 170;
    const WAVE_AMP_  = 70;
    const WAVE_PER_  = 2.4;
    const START_X_   = 260;
    const chosen_    = stateRef.current.chosenGates;
    const gates_     = chosen_?.gates || [];
    const curIdx_    = gates_.findIndex(g => g.lesson_id === chosen_?.currentGateId);
    let startX_ = targetBook.x;
    let startY_ = targetBook.y + 150;
    console.log('[adv] startX_ =', startX_, '| targetBook.x =', targetBook.x, '| chosen gates count =', gates_.length);

    if (curIdx_ >= 0) {
      startX_ = targetBook.x + START_X_ + curIdx_ * SPACING_;
      startY_ = targetBook.y + Math.sin(curIdx_ / WAVE_PER_) * WAVE_AMP_ - 50;
    }
    // Remember exactly which book owns the road so the render loop and
    // the player position can never disagree about it.
    stateRef.current.roadBookId = targetBook.loc.id;

    const player = { x: startX_, y: startY_, vx: 0, vy: 0, phase: 0 };
    const cam = { x: player.x, y: player.y };

    let t = 0, last = performance.now(), raf = 0, running = false;
    let nearBook = null, opening = null, transitionDone = false;
    const keys = new Set();
    const trail = [];
    let trailTimer = 0;
    const particles = [];
    let joyActive = false, joyId = -1;
    let joyOrigin = { x: 0, y: 0 }, joyVec = { x: 0, y: 0 };
    let driftTarget = null;

    const show = (el, on, extra) => {
      if (!el) return;
      el.style.opacity = on ? '1' : '0';
      el.style.pointerEvents = on ? 'auto' : 'none';
      if (extra) Object.assign(el.style, extra);
    };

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
      if (stateRef.current.orbitHits && stateRef.current.orbitHits.length) {
        for (const h of stateRef.current.orbitHits) {
          if (Math.hypot(p.x - h.x, p.y - h.y) <= h.r) {
            if (h.gate.unlocked || h.gate.passed) {
              // Hearts gate — refetch before deciding.
              const gateId = h.gate.lesson_id;
              const bookId = chosenMaterial;
              fetchHearts().then((hs) => {
                if (!hs) {
                  console.warn('[hearts] refetch returned null — allowing anyway (fail open)');
                  navigate(`/adventure/gate/${gateId}?book=${bookId}`);
                  return;
                }
                if (hs.hearts <= 0) {
                  setShowNoHearts(true);
                  return;
                }
                navigate(`/adventure/gate/${gateId}?book=${bookId}`);
              });
            } else {
              // Locked — show why.
              try { Audio.init(); } catch {}
              const g = h.gate;
              const b = g.blockedBy;
              if (b && b.type === 'cross_book_wave') {
                const n = b.required_in_other_subject || 'N';
                setLockedHint({
                  en: 'Pass ' + n + ' gates in another subject first',
                  ar: 'اجتز ' + n + ' بوابات في مادة أخرى أولاً',
                });
              } else if (b && b.type === 'same_book_previous') {
                setLockedHint({
                  en: 'Pass "' + (b.title_en || 'the previous gate') + '" first',
                  ar: 'اجتز "' + (b.title_ar || 'البوابة السابقة') + '" أولاً',
                });
              } else {
                setLockedHint({
                  en: 'Finish the previous gate first',
                  ar: 'أكمل البوابة السابقة أولاً',
                });
              }
            }
            return;
          }
        }
        if (stateRef.current.orbitViewAll) {
          const v = stateRef.current.orbitViewAll;
          if (Math.hypot(p.x - v.x, p.y - v.y) <= v.r) {
            navigate(`/adventure?book=${chosenMaterial}`);
            return;
          }
        }
      }
      if (e.pointerType === 'touch') {
        if (p.x < w * 0.45) {
          joyActive = true; joyId = e.pointerId; joyOrigin = p; joyVec = { x: 0, y: 0 };
          if (joystickRef.current) {
            joystickRef.current.style.left = p.x + 'px';
            joystickRef.current.style.top = p.y + 'px';
            joystickRef.current.style.opacity = '1';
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
          if (e.button === 2 && !hit.locked) {
            try { localStorage.setItem('adventure_material', hit.loc.id); } catch {}
            navigate(`/adventure?book=${hit.loc.id}`); return;
          }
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
        if (joystickRef.current) joystickRef.current.style.opacity = '0';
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
        y: clamp(sy - h * 0.5 + cam.y, -900, 900),
      };
    }
    function hitBook(sx, sy) {
      for (const b of world.books) {
        if (!b.onScreen) continue;
        const d = Math.hypot(sx - b.sx, sy - b.sy);
        if (d < 120 * (b.sscale || 1)) return b;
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
        const life = 1.1 + Math.random() * 0.8;
        particles.push({
          x: book.x, y: book.y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life, maxLife: life, color: book.accent,
          size: 1.6 + Math.random() * 3.4,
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
          if (pageTurnRef.current) {
            pageTurnRef.current.style.opacity = '1';
            if (pageLeftRef.current) pageLeftRef.current.style.transform = 'rotateY(-88deg)';
            if (pageRightRef.current) pageRightRef.current.style.transform = 'rotateY(88deg)';
          }
          setTimeout(() => {
            // Press Space / Enter / tap a cube → jump straight into the
            // arcade game for the chosen book's current gate. This page
            // is for the game, not for the lesson — the lesson lives in
            // the school module.
            const cg = stateRef.current.chosenGates;
            if (cg && cg.currentGateId) {
              navigate(`/adventure/gate/${cg.currentGateId}?book=${chosenMaterial}`);
            } else if (cg && cg.gates && cg.gates.length) {
              const first = cg.gates.find(g => g.unlocked) || cg.gates[0];
              navigate(`/adventure/gate/${first.lesson_id}?book=${chosenMaterial}`);
            }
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

      player.vx += tx * DRIFT_ACCEL * 1.8 * dt;
      player.vy += ty * DRIFT_ACCEL * 1.8 * dt;
      const damp = Math.exp(-DRIFT_DAMP * dt);
      player.vx *= damp; player.vy *= damp;
      const sp = Math.hypot(player.vx, player.vy);
      if (sp > MAX_SPEED * 1.6) {
        player.vx = (player.vx / sp) * MAX_SPEED * 1.6;
        player.vy = (player.vy / sp) * MAX_SPEED * 1.6;
      }
      player.x = clamp(player.x + player.vx * dt, 60, world.width - 60);
      player.y = clamp(player.y + player.vy * dt, -900, 900);
      const speed01 = Math.min(1, Math.hypot(player.vx, player.vy) / MAX_SPEED);
      player.phase += dt * (1 + speed01 * 1.5);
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
          setBookInfo({ en: best.loc.title_en || '', ar: best.loc.title_ar || '', locked: best.locked });
          show(bookPanelRef.current, true, { transform: 'translateX(-50%) translateY(0)' });
          show(interactBtnRef.current, !best.locked, { transform: 'scale(1)' });
          show(detailsBtnRef.current, !best.locked);
        } else {
          show(bookPanelRef.current, false, { transform: 'translateX(-50%) translateY(18px)' });
          show(interactBtnRef.current, false, { transform: 'scale(0.88)' });
          show(detailsBtnRef.current, false);
        }
      }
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
      drawSky(ctx, w, h, cam, t, PAL);
      if (isDark) {
        drawStars(ctx, w, h, cam, t);
      } else {
        drawClouds(ctx, w, h, cam, t, world.clouds);
        drawBirds(ctx, w, h, cam, t, flocksFar);
      }

      ctx.save();
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let i = 0; i < world.books.length - 1; i++) {
          const a = world.books[i], b = world.books[i + 1];
          if (a.locked || b.locked) continue;
          ctx.moveTo(camSX + a.x, camSY + a.y);
          ctx.lineTo(camSX + b.x, camSY + b.y);
        }
        if (pass === 0) {
          ctx.setLineDash([]);
          ctx.strokeStyle = 'rgba(122, 84, 34, 0.10)';
          ctx.lineWidth = 3;
        } else {
          ctx.setLineDash([2, 10]);
          ctx.lineDashOffset = -t * 14;
          ctx.strokeStyle = 'rgba(138, 96, 36, 0.55)';
          ctx.lineWidth = 1.2;
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      let hottestBook = null, hottestGlow = 0;
      const questsByLocation = new Map();
      for (const q of (stateRef.current.quests || [])) {
        if (!q.location_id || q.claimed) continue;
        const prior = questsByLocation.get(q.location_id);
        if (!prior || (!prior.complete && q.complete)) questsByLocation.set(q.location_id, q);
      }
      for (const b of world.books) {
        const sx = camSX + b.x;
        const sy = camSY + b.y;
        const bob = Math.sin(t * 1.4 + b.bob) * 8;
        const hot = b.glow;
        if (hot > hottestGlow) { hottestGlow = hot; hottestBook = b; }
        b.sx = sx; b.sy = sy; b.sscale = 1 + hot * 0.08;
        // Does this book have a journey road attached?
        const hasRoad = !!(stateRef.current.chosenGates && (
          b.loc.id === chosenMaterial ||
          (stateRef.current.chosenGates.book && b.loc.id === stateRef.current.chosenGates.book.id)
        ));
        // Cube cull: everything else about the book skips when off-screen.
        const cubeOnScreen = !(sx < -300 || sx > w + 300);
        // Road cull: the road spans from the cube to cube + 260 + N*170.
        // Only skip the entire book when BOTH the cube and the road are out.
        const roadEnd = hasRoad
          ? sx + 260 + (stateRef.current.chosenGates.gates?.length || 0) * 170
          : sx;
        const roadOnScreen = hasRoad && !(roadEnd < -120 || sx > w + 120);
        b.onScreen = cubeOnScreen || roadOnScreen;
        if (!b.onScreen) continue;

        if (hot > 0.02 && !b.locked) {
          ctx.save();
          const gr = ctx.createRadialGradient(sx, sy + bob, 0, sx, sy + bob, 200);
          gr.addColorStop(0, `rgba(255, 238, 198, ${0.62 * hot})`);
          gr.addColorStop(0.55, `rgba(255, 226, 170, ${0.22 * hot})`);
          gr.addColorStop(1, 'rgba(255, 226, 170, 0)');
          ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(sx, sy + bob, 200, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        if (beaconRef.current.has(b.loc.id)) {
          const bx = sx, byBot = sy + bob, byTop = byBot - 460;
          const pulse = 0.65 + 0.35 * Math.sin(t * 2.0);
          const bg = ctx.createLinearGradient(0, byTop, 0, byBot);
          bg.addColorStop(0, 'rgba(255,224,150,0)');
          bg.addColorStop(0.55, `rgba(255,224,150,${0.22 * pulse})`);
          bg.addColorStop(1, `rgba(255,236,180,${0.60 * pulse})`);
          ctx.save();
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(bx - 34, byBot); ctx.lineTo(bx - 7, byTop);
          ctx.lineTo(bx + 7, byTop); ctx.lineTo(bx + 34, byBot);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.translate(sx, sy + bob);
        ctx.scale(b.sscale, b.sscale);
        const p = b.current ? (progress?.steps_within_segment || 0) / 3 : 0;
        drawGrimoire(ctx, 130, 200, b.loc, t, hot > 0.35, b.accent, b.locked, b.current, p);
        if (stateRef.current.chosenGates && b.loc.id === stateRef.current.roadBookId) {
          const gates = stateRef.current.chosenGates.gates || [];
          const currentId = stateRef.current.chosenGates.currentGateId;

          // ── The journey: a winding road through the sky ──
          // Each gate is a waypoint along a horizontal path. The rider
          // walks the road; the camera follows; passed gates fade behind,
          // the next gate glows ahead. No clustering.
          const SPACING   = 170;
          const WAVE_AMP  = 70;
          const WAVE_PER  = 2.4;
          const START_X   = 260;
          const gateR     = 24;
          const tailH     = 10;

          stateRef.current.orbitHits = [];

          // reset transform so we draw in raw screen coordinates,
          // independent of the cube's translate/scale
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          // 1) the dashed path — a gentle curve through every gate
          ctx.save();
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(184,134,47,0.30)';
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.setLineDash([12, 10]);
          ctx.beginPath();
          for (let i = 0; i < gates.length; i++) {
            const wx = camSX + b.x + START_X + i * SPACING;
            const wy = camSY + b.y + Math.sin(i / WAVE_PER) * WAVE_AMP;
            if (i === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // 2) each gate along the path
          for (let i = 0; i < gates.length; i++) {
            const g = gates[i];
            const gx = camSX + b.x + START_X + i * SPACING;
            const gy = camSY + b.y + Math.sin(i / WAVE_PER) * WAVE_AMP;

            // cull far-off gates to save draw time
            if (gx < -60 || gx > w + 60) continue;

            const isCurrent = g.lesson_id === currentId;
            const isPassed  = g.passed;
            const isLocked  = !g.unlocked && !g.passed;

            let fill, edge, fg, body;
            if (isPassed) {
              fill = '#4E9C89'; edge = '#8FD3BC'; fg = '#FFFFFF'; body = 'check';
            } else if (isCurrent) {
              fill = '#F7E3B0'; edge = '#C4765A'; fg = '#1B1410'; body = 'num';
            } else if (isLocked) {
              fill = 'rgba(20,18,40,0.9)'; edge = 'rgba(232,200,122,0.28)';
              fg = 'rgba(232,200,122,0.5)'; body = 'lock';
            } else {
              fill = '#FFFDF6'; edge = 'rgba(184,134,47,0.75)';
              fg = '#241A0E'; body = 'num';
            }

            // halo on the current gate
            if (isCurrent) {
              const gl = ctx.createRadialGradient(gx, gy, gateR * 0.5, gx, gy, gateR * 3.4);
              gl.addColorStop(0, 'rgba(247,227,176,0.9)');
              gl.addColorStop(0.55, 'rgba(247,227,176,0.4)');
              gl.addColorStop(1, 'rgba(247,227,176,0)');
              ctx.fillStyle = gl;
              ctx.beginPath(); ctx.arc(gx, gy, gateR * 3.4, 0, Math.PI * 2); ctx.fill();
            }

            // pin circle
            ctx.save();
            if (isCurrent) { ctx.shadowColor = 'rgba(247,227,176,0.9)'; ctx.shadowBlur = 22; }
            ctx.fillStyle = fill;
            ctx.strokeStyle = edge;
            ctx.lineWidth = isCurrent ? 3.5 : 2;
            ctx.beginPath();
            ctx.arc(gx, gy, gateR, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();

            // pin tail
            ctx.save();
            ctx.fillStyle = fill;
            ctx.strokeStyle = edge;
            ctx.lineWidth = isCurrent ? 2.2 : 1.4;
            ctx.beginPath();
            ctx.moveTo(gx - 7, gy + gateR - 4);
            ctx.lineTo(gx, gy + gateR + tailH);
            ctx.lineTo(gx + 7, gy + gateR - 4);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();

            // icon
            if (body === 'check') {
              ctx.save();
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 3;
              ctx.lineCap = 'round'; ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.moveTo(gx - 7, gy + 1);
              ctx.lineTo(gx - 1, gy + 7);
              ctx.lineTo(gx + 8, gy - 5);
              ctx.stroke();
              ctx.restore();
            } else if (body === 'lock') {
              ctx.save();
              ctx.strokeStyle = 'rgba(232,200,122,0.7)';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(gx, gy - 3, 4, Math.PI, 0);
              ctx.stroke();
              ctx.fillStyle = 'rgba(232,200,122,0.6)';
              ctx.fillRect(gx - 5, gy, 10, 8);
              ctx.restore();
            } else {
              ctx.fillStyle = fg;
              ctx.font = '700 17px "Cormorant Garamond",Georgia,serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(g.index), gx, gy + 1);
            }

            // label under the pin
            ctx.save();
            ctx.fillStyle = isLocked ? 'rgba(60,50,90,0.4)' : 'rgba(60,50,90,0.75)';
            ctx.font = '600 10px "Inter", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            const label = (g.title_en || g.title_ar || '').slice(0, 20);
            ctx.fillText(label, gx, gy + gateR + tailH + 8);
            ctx.restore();

            // hit region
            stateRef.current.orbitHits.push({
              x: gx, y: gy, r: gateR + 8, gate: g,
            });
          }

          ctx.restore(); // undo the setTransform save

          stateRef.current.orbitViewAll = null;
        }
        ctx.restore();

        if (!b.locked) {
          const quest = questsByLocation.get(b.loc.id);
          if (quest) {
            const qx = sx;
            const qy = sy + bob - 165 - Math.sin(t * 3 + b.bob) * 3;
            const isClaimable = !!quest.complete;
            const pulse = 0.75 + 0.25 * Math.sin(t * 2.6 + b.bob);
            ctx.save();
            if (isClaimable) {
              const badgeR = 15 + pulse * 3;
              const bg = ctx.createRadialGradient(qx, qy, 0, qx, qy, badgeR * 2.2);
              bg.addColorStop(0, `rgba(255,220,120,${0.50 * pulse})`);
              bg.addColorStop(0.6, `rgba(255,200,80,${0.22 * pulse})`);
              bg.addColorStop(1, 'rgba(255,200,80,0)');
              ctx.fillStyle = bg;
              ctx.beginPath(); ctx.arc(qx, qy, badgeR * 2.2, 0, Math.PI * 2); ctx.fill();
              const grad = ctx.createLinearGradient(qx - badgeR, qy - badgeR, qx + badgeR, qy + badgeR);
              grad.addColorStop(0, PAL.goldBright); grad.addColorStop(1, PAL.gold);
              ctx.fillStyle = grad;
              ctx.beginPath(); ctx.arc(qx, qy, badgeR, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
              ctx.fillStyle = PAL.ink;
              ctx.font = `900 ${Math.round(badgeR * 1.3)}px ${UI.sans}`;
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('!', qx, qy + 1);
            } else {
              const dotR = 5 + pulse * 2;
              ctx.fillStyle = `rgba(80,150,240,${0.85 * pulse})`;
              ctx.beginPath(); ctx.arc(qx, qy, dotR, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = `rgba(180,220,255,${0.9 * pulse})`;
              ctx.lineWidth = 1.2; ctx.stroke();
            }
            ctx.restore();
          }
        }
      }

      if (hottestGlow > 0.35 && hottestBook) {
        const _id = hottestBook.loc && hottestBook.loc.id;
        if (_id && _id !== hoverRef.current) { hoverRef.current = _id; Audio.hover(); }
      } else hoverRef.current = null;

      if (trail.length > 2) {
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = trail.length - 1; i > 0; i--) {
          const a = 1 - i / trail.length;
          const p0 = trail[i], p1 = trail[i - 1];
          ctx.globalAlpha = a * a * 0.46;
          ctx.strokeStyle = rgba({ r: 255, g: 226, b: 164 }, 1);
          ctx.lineWidth = 1 + a * 5;
          ctx.beginPath();
          ctx.moveTo(camSX + p0.x, camSY + p0.y);
          ctx.lineTo(camSX + p1.x, camSY + p1.y);
          ctx.stroke();
        }
        ctx.restore();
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

      {
        const _sp = Math.min(1, Math.hypot(player.vx, player.vy) / MAX_SPEED);
        const _now = performance.now();
        if (_sp > 0.15 && _now - stepTimeRef.current > 400 - _sp * 160) {
          stepTimeRef.current = _now;
          Audio.step(_sp);
        }
      }

      drawCharacter(ctx, camSX + player.x, camSY + player.y, t, player.phase,
        Math.min(1, Math.hypot(player.vx, player.vy) / MAX_SPEED),
        trail.map(p => ({ x: camSX + p.x, y: camSY + p.y })),
        baseStyle, hairStyle, topStyle);

      drawBirds(ctx, w, h, cam, t, flocksNear);

      const vg = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.34, w / 2, h * 0.46, Math.max(w, h) * 0.82);
      vg.addColorStop(0, 'rgba(120,82,36,0)');
      vg.addColorStop(0.62, 'rgba(120,82,36,0.10)');
      vg.addColorStop(1, 'rgba(108,70,28,0.38)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      drawWeather(ctx, w, h, t, weather);
      drawOrnamentFrame(ctx, w, h);
      if (opening) {
        const p = Math.min(1, opening.t / 1.05);
        ctx.fillStyle = `rgba(240,228,200,${p * p * 0.7})`;
        ctx.fillRect(0, 0, w, h);
      }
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
  }, [loading, error, needsEnrollment, needsAvatar, chosenMaterial, bookUnits, chosenGates, navigate, isDark]);

  const handleInteract = useCallback(() => {
    const near = stateRef.current.nearBook;
    if (near && !near.locked) window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
  }, []);
    const handleDetails = useCallback(() => {
    const near = stateRef.current.nearBook;
    // Same rule as the cube tap: open the book the student is standing at.
    if (near) {
      try { localStorage.setItem('adventure_material', near.loc.id); } catch {}
      navigate(`/adventure?book=${near.loc.id}`);
    }
  }, [navigate]);
  const toggleSound = useCallback(() => {
    Audio.init();
    setSoundOn(prev => { const next = !prev; Audio.setEnabled(next); return next; });
  }, []);

  useEffect(() => { if (needsEnrollment) navigate('/school'); }, [needsEnrollment, navigate]);

  const playable = !loading && !error && !needsAvatar && !needsEnrollment;
  const atlasPct = hudStats.total ? hudStats.unlocked / hudStats.total : 0;

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', background: PAL.sky0 }}>
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none', cursor: 'crosshair' }} />

      {playable && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
          {lockedHint && (
        <div style={{
          position: 'absolute', top: 96, left: '50%', transform: 'translateX(-50%)',
          padding: '14px 28px', borderRadius: 10,
          background: 'rgba(20,16,42,0.94)',
          border: '1px solid rgba(232,200,122,0.55)',
          color: '#F7E3B0',
          fontFamily: UI.sans, fontSize: 13.5, fontWeight: 700,
          boxShadow: '0 14px 40px rgba(0,0,0,0.55), 0 0 0 1px rgba(247,227,176,0.1)',
          zIndex: 26, pointerEvents: 'none',
          textAlign: 'center', maxWidth: 460, minWidth: 320,
          animation: 'lockedHintIn 0.35s cubic-bezier(0.16,1,0.3,1)',
        }}>
          <div style={{ marginBottom: 6, letterSpacing: 0.3 }}>🔒 {lockedHint.en}</div>
          <div style={{ fontFamily: UI.arabic, direction: 'rtl', fontSize: 15, opacity: 0.9 }}>{lockedHint.ar}</div>
        </div>
      )}

      {arrivalUnlock && (
            <div style={{
              position: 'absolute', top: 96, left: '50%', transform: 'translateX(-50%)',
              padding: '12px 26px', borderRadius: 999,
              background: `linear-gradient(135deg, ${UI.goldLit}, #C4765A)`,
              color: UI.ink, fontFamily: UI.sans, fontSize: 12.5, fontWeight: 800,
              letterSpacing: 1.6, textTransform: 'uppercase',
              boxShadow: '0 12px 44px rgba(232,200,122,0.45), 0 0 0 6px rgba(232,200,122,0.08)',
              zIndex: 25, pointerEvents: 'none',
              animation: 'fadeOut 4.2s ease-in forwards',
            }}>{uiText("✨ New location unlocked")}</div>
          )}

          <div style={{
            position: 'absolute', top: 32, left: 34, pointerEvents: 'auto',
            padding: '14px 22px 12px', borderRadius: 4,
            background: UI.glass, backdropFilter: UI.blur, WebkitBackdropFilter: UI.blur,
            border: `1px solid ${UI.edge}`, boxShadow: shadow.lift,
          }}>
            <div style={{ display: 'flex', gap: 20, alignItems: 'baseline' }}>
              <InkStat label="XP" value={hudStats.xp} />
              <Rune /><InkStat label={t('adventure.gems')} value={hudStats.gems} />
              <Rune /><InkStat label={t('adventure.steps')} value={`${hudStats.steps}/3`} />
              <Rune /><InkStat label={t('adventure.atlas')} value={`${hudStats.unlocked}/${hudStats.total}`} />
              <Rune /><InkStat label={t('adventure.hearts')} value={heartsState ? `${heartsState.hearts}/${heartsState.hearts_max}` : '—'} />
            </div>
            <div style={{ marginTop: 11, height: 2, background: 'rgba(184,134,47,0.18)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{
                width: `${Math.round(atlasPct * 100)}%`, height: '100%',
                background: `linear-gradient(90deg, rgba(232,200,122,0.45), ${PAL.goldBright})`,
                boxShadow: `0 0 10px ${PAL.goldDim}`,
                transition: 'width 0.8s cubic-bezier(0.16,1,0.3,1)',
              }} />
            </div>
          </div>

          <div style={{ position: 'absolute', top: 32, right: 34, display: 'flex', gap: 10, pointerEvents: 'auto' }}>
            <Medallion onClick={() => setSoundOpen(o => !o)} title={t('adventure.sound')} active={soundOpen}>♪</Medallion>
            <Medallion onClick={() => navigate('/school')} title={t('dashboard.school')}>{'‹'}</Medallion>
          </div>

          {soundOpen && (
            <div style={{
              position: 'absolute', top: 84, right: 34, zIndex: 40, pointerEvents: 'auto',
              minWidth: 240, padding: 16, borderRadius: 6,
              background: UI.glassDeep, backdropFilter: UI.blur, WebkitBackdropFilter: UI.blur,
              border: `1px solid ${UI.edge}`, boxShadow: shadow.panel,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingBottom: 10, borderBottom: `1px solid ${UI.edge}` }}>
                <span style={{ fontFamily: UI.sans, fontSize: 9.5, letterSpacing: 2, textTransform: 'uppercase', color: PAL.goldDim }}>{t('adventure.sound')}</span>
                <button onClick={toggleSound} style={{
                  ...pill, color: soundOn ? PAL.ink : PAL.goldDim,
                  background: soundOn ? PAL.gold : 'transparent',
                  borderColor: soundOn ? PAL.gold : UI.edge,
                }}>{soundOn ? 'On' : uiText("Off")}</button>
              </div>
              <SoundPicker soundOn={soundOn} onToggle={toggleSound} onClose={() => setSoundOpen(false)} />
            </div>
          )}

          <div style={{ position: 'absolute', right: 34, top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: 12, pointerEvents: 'auto' }}>
            <Medallion big onClick={() => navigate('/adventure/passport')}>🗺</Medallion>
            <Medallion big badge={questCount} onClick={() => navigate('/adventure/quests')}>📜</Medallion>
            <Medallion big badge={bagCount} onClick={() => navigate('/adventure/inventory')}>🎒</Medallion>
            <Medallion big onClick={() => navigate('/adventure/avatar')}>🎨</Medallion>
            <Medallion big onClick={changeBook}>🔄</Medallion>
          </div>

          <div ref={bookPanelRef} style={{
            position: 'absolute', bottom: 88, left: '50%',
            transform: 'translateX(-50%) translateY(18px)',
            opacity: 0, pointerEvents: 'none',
            transition: 'opacity 0.4s cubic-bezier(0.16,1,0.3,1), transform 0.42s cubic-bezier(0.16,1,0.3,1)',
            minWidth: 360, maxWidth: 'calc(100vw - 140px)',
            padding: '20px 34px 18px', textAlign: 'center',
            background: UI.glassDeep, backdropFilter: UI.blur, WebkitBackdropFilter: UI.blur,
            border: `1px solid ${UI.edge}`, borderRadius: 5, boxShadow: shadow.panel,
          }}>
            <div style={{ fontFamily: UI.sans, fontSize: 9.5, letterSpacing: 2.6, textTransform: 'uppercase', color: PAL.goldDim }}>{bookInfo.en}</div>
            <div style={{ marginTop: 7, fontFamily: UI.arabic, fontSize: 27, fontWeight: 700, color: PAL.parchment, direction: 'rtl', lineHeight: 1.3 }}>{bookInfo.ar}</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginTop: 16, paddingTop: 14, borderTop: `1px solid ${UI.edge}` }}>
              {bookInfo.locked ? (
                <div style={{ fontFamily: UI.sans, fontSize: 11, color: PAL.goldDim, letterSpacing: 0.4 }}>
                  🔒&nbsp;&nbsp;Finish the previous locations&nbsp;&nbsp;·&nbsp;&nbsp;<span style={{ direction: 'rtl', fontFamily: UI.arabic }}>أكمل المواقع السابقة</span>
                </div>
              ) : (
                <>
                  <span style={{ fontFamily: UI.sans, fontSize: 11, color: PAL.parchmentDim, letterSpacing: 0.3 }}>{uiText("Press ")}<kbd style={kbd}>{t('adventure.space')}</kbd>{uiText(" to enter")}</span>
                  <Rune />
                  <button ref={detailsBtnRef} onClick={handleDetails} style={{ ...pill, opacity: 0, transition: 'opacity 0.24s' }}>{t('adventure.details')}</button>
                </>
              )}
            </div>
          </div>

          <div ref={joystickRef} style={{
            position: 'absolute', zIndex: 20, width: 128, height: 128, borderRadius: '50%',
            border: `1px solid ${UI.edge}`,
            background: 'radial-gradient(circle at 50% 50%, rgba(255,252,244,0.62), rgba(240,222,190,0.42))',
            backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
            pointerEvents: 'none', opacity: 0, transition: 'opacity 0.22s',
            transform: 'translate(-50%,-50%)',
            boxShadow: '0 6px 22px rgba(110,72,28,0.16)',
          }}>
            <div ref={joystickKnobRef} style={{
              position: 'absolute', top: '50%', left: '50%', width: 46, height: 46,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 28%, #F3D98F, #A8761F)',
              transform: 'translate(-50%,-50%)',
              boxShadow: '0 4px 18px rgba(122,84,30,0.42)',
            }} />
          </div>
        </div>
      )}

      {loading && (
        <Overlay>
          <RuneOrnament />
          <h1 style={h1style}>{t('adventure.openingAtlas')}</h1>
          <h2 style={h2style}>جارٍ فتح الأطلس</h2>
        </Overlay>
      )}

      {error && !loading && (
        <Overlay>
          <div style={{
            background: UI.glassDeep, backdropFilter: UI.blur, WebkitBackdropFilter: UI.blur,
            border: `1px solid ${UI.edge}`, borderRadius: 5, padding: '40px 44px',
            maxWidth: 460, boxShadow: shadow.panel,
          }}>
            <h1 style={{ ...h1style, color: '#9C3A2E', textShadow: 'none' }}>{t('adventure.atlasSilent')}</h1>
            <h2 style={h2style}>الأطلس صامت</h2>
            <p style={{ color: PAL.parchmentDim, fontSize: 13.5, lineHeight: 1.8, margin: '18px 0 26px', fontFamily: UI.sans }}>{error}</p>
            <button onClick={fetchAll} style={cta}>Try Again · حاول مجدداً</button>
          </div>
        </Overlay>
      )}

      {needsAvatar && !loading && !error && (
        <Overlay>
          <h1 style={h1style}>{t('adventure.chooseSpirit')}</h1>
          <h2 style={h2style}>اختر روحك</h2>
          <div style={{ display: 'flex', gap: 48, justifyContent: 'center', flexWrap: 'wrap', marginTop: 40 }}>
            {avatarBases.map(base => (
              <AvatarCard key={base.code} base={base} onPick={() => selectAvatar(base.code, base.id)} />
            ))}
          </div>
        </Overlay>
      )}

      {!loading && !error && !needsEnrollment && !needsAvatar && !chosenMaterial &&
       stateRef.current.locations && stateRef.current.locations.length > 0 && (
        <ChooseStage
          baseCode={stateRef.current.avatar?.base_code || 'boy'}
          locations={subjectChoices.length ? subjectChoices : stateRef.current.locations}
          onComplete={(id) => setChosenMaterial(id)}
          onCancel={cancelChangeBook}
        />
      )}

      {showNoHearts && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 80,
          background: 'rgba(8,4,22,0.88)',
          backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 24,
        }}>
          <div style={{
            background: 'linear-gradient(180deg, rgba(20,16,42,0.96), rgba(10,8,26,0.98))',
            border: '1px solid rgba(232,200,122,0.55)',
            borderRadius: 14, padding: '40px 48px',
            maxWidth: 460, textAlign: 'center',
            boxShadow: '0 30px 80px rgba(0,0,0,0.75)',
          }}>
            <div style={{ fontSize: 64, marginBottom: 12 }}>💔</div>
            <h2 style={{
              fontFamily: UI.serif, fontSize: 28, color: UI.goldLit,
              margin: '0 0 8px', letterSpacing: 0.6,
            }}>
              {isAr ? 'لا قلوب متبقية' : uiText("Out of hearts")}
            </h2>
            <p style={{
              fontFamily: UI.arabic, direction: 'rtl', fontSize: 17,
              color: UI.textDim, margin: '4px 0 20px',
            }}>لا يمكنك لعب بوابة جديدة الآن</p>
            <p style={{
              fontFamily: UI.sans, fontSize: 13.5, color: UI.textDim,
              lineHeight: 1.6, marginBottom: 22,
            }}>
              {isAr
                ? `القلب التالي خلال ${heartsState?.hearts_refill_minutes || 30} دقيقة`
                : `Next heart in ${heartsState?.hearts_refill_minutes || 30} minutes`}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => fetchHearts()}
                style={{
                  padding: '12px 30px', borderRadius: 999,
                  border: `1px solid ${UI.edgeLit}`, background: 'transparent',
                  color: UI.gold, fontFamily: UI.sans, fontSize: 13,
                  fontWeight: 700, letterSpacing: 0.6, cursor: 'pointer',
                }}>
                {isAr ? 'تحديث' : uiText("Refresh")}
              </button>
              <button
                type="button"
                onClick={() => setShowNoHearts(false)}
                style={{
                  padding: '12px 30px', borderRadius: 999, border: 'none',
                  background: `linear-gradient(135deg, ${UI.goldLit}, #C4765A)`,
                  color: UI.ink, fontFamily: UI.sans, fontSize: 13,
                  fontWeight: 800, letterSpacing: 0.6, cursor: 'pointer',
                }}>
                {isAr ? 'حسنًا' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}

      {cinematic && (
        <CinematicOverlay
          key={cinematic.book.id}
          book={cinematic.book}
          onDone={() => { beaconRef.current.add(cinematic.book.id); setCinematic(null); }}
        />
      )}

      <div ref={pageTurnRef} style={{
        position: 'absolute', inset: 0, zIndex: 100, pointerEvents: 'none',
        perspective: 1800, opacity: 0, transition: 'opacity 0.14s',
      }}>
        <div ref={pageLeftRef} style={{
          position: 'absolute', top: 0, height: '100%', width: '50%', left: 0,
          background: 'linear-gradient(to right, #F5E6C8, #E2CE9E)',
          transformOrigin: 'left center', transform: 'rotateY(0deg)',
          transition: 'transform 0.66s cubic-bezier(0.6,0,0.35,1)',
          boxShadow: 'inset -30px 0 60px rgba(120,80,30,0.22)',
        }} />
        <div ref={pageRightRef} style={{
          position: 'absolute', top: 0, height: '100%', width: '50%', left: '50%',
          background: 'linear-gradient(to left, #F5E6C8, #E2CE9E)',
          transformOrigin: 'right center', transform: 'rotateY(0deg)',
          transition: 'transform 0.66s cubic-bezier(0.6,0,0.35,1)',
          boxShadow: 'inset 30px 0 60px rgba(120,80,30,0.22)',
        }} />
      </div>

      <style>{`
        @keyframes lockedHintIn {
          0%   { opacity: 0; transform: translate(-50%, -14px) scale(0.94); }
          100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
        @keyframes fadeOut {
          0%, 60% { opacity: 1; transform: translateX(-50%) translateY(0); }
          100%    { opacity: 0; transform: translateX(-50%) translateY(-12px); }
        }
      `}</style>
    </div>
  );
}

function CinematicOverlay({ book, onDone }) {
  const { t } = useLocale();
  const [prog, setProg] = useState(0);
  const startRef = useRef(performance.now());
  const doneRef = useRef(false);
  useEffect(() => {
    let raf;
    const tick = (now) => {
      const elapsed = (now - startRef.current) / 1000;
      setProg(elapsed);
      if (elapsed >= 5.5) {
        if (!doneRef.current) { doneRef.current = true; onDone(); }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);
  const darken = Math.min(1, prog / 0.5);
  const rise = Math.min(1, Math.max(0, (prog - 0.5) / 1.5));
  const textIn = Math.min(1, Math.max(0, (prog - 2.0) / 0.8));
  const fadeOut = Math.max(0, (prog - 4.5) / 1.0);
  const bookY = (1 - rise) * 120;
  const titleEn = book.title_en || book.subject_name_en || '';
  const titleAr = book.title_ar || book.subject_name_ar || '';
  return (
    <div onClick={onDone} style={{
      position: 'absolute', inset: 0, zIndex: 200,
      background: `radial-gradient(ellipse at 50% 45%, rgba(22,12,44,${0.78 * darken}), rgba(8,4,22,${0.96 * darken}))`,
      backdropFilter: `blur(${10 * darken}px)`, WebkitBackdropFilter: `blur(${10 * darken}px)`,
      opacity: 1 - fadeOut, transition: 'opacity 0.4s', cursor: 'pointer', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', left: '50%', top: '42%', width: 420, height: 420,
        marginLeft: -210, marginTop: -210,
        background: `radial-gradient(circle, rgba(255,220,140,${0.22 * rise}), transparent 60%)`,
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', left: '50%', top: `calc(42% + ${bookY}px)`,
        width: 3, height: `${420 * rise}px`, marginLeft: -1.5,
        background: 'linear-gradient(to top, rgba(255,236,180,0.95), rgba(255,220,140,0))',
        boxShadow: `0 0 ${36 * rise}px rgba(255,220,140,0.85)`,
        opacity: rise * (1 - fadeOut * 0.7), pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', left: '50%', top: '42%',
        transform: `translate(-50%, -50%) translateY(${bookY}px) scale(${0.65 + rise * 0.35}) rotate(${rise * 9}deg)`,
        fontSize: 130,
        filter: `drop-shadow(0 0 ${44 * rise}px rgba(255,220,140,${0.85 * rise}))`,
        opacity: rise * (1 - fadeOut), pointerEvents: 'none',
      }}>📖</div>
      <div style={{
        position: 'absolute', left: '50%', top: '62%', transform: 'translateX(-50%)',
        textAlign: 'center', width: '82%', maxWidth: 560,
        opacity: textIn * (1 - fadeOut), pointerEvents: 'none',
      }}>
        <div style={{ fontFamily: '"Cormorant Garamond",Georgia,serif', fontSize: 40, letterSpacing: 4, fontWeight: 500, color: '#E8C87A', textShadow: '0 0 44px rgba(232,200,122,0.75)', marginBottom: 10 }}>{t('adventure.newLocation')}</div>
        <div style={{ fontFamily: '"Cairo","Tajawal",system-ui,sans-serif', fontSize: 22, direction: 'rtl', color: '#C8A866', marginBottom: 30 }}>موقع جديد مفتوح</div>
        <div style={{ width: 90, height: 1, margin: '0 auto 26px', background: 'linear-gradient(to right, transparent, #E8C87A, transparent)' }} />
        <div style={{ fontFamily: '"Cormorant Garamond",Georgia,serif', fontSize: 26, letterSpacing: 2, color: '#F0DCB0', marginBottom: 8 }}>{titleEn}</div>
        <div style={{ fontFamily: '"Cairo","Tajawal",system-ui,sans-serif', fontSize: 18, direction: 'rtl', color: '#D4B882' }}>{titleAr}</div>
      </div>
      <div style={{
        position: 'absolute', left: '50%', bottom: 42, transform: 'translateX(-50%)',
        fontFamily: '"Inter", system-ui, sans-serif', fontSize: 10.5, letterSpacing: 3,
        color: 'rgba(232,200,122,0.55)', textTransform: 'uppercase',
        opacity: (textIn * 0.7) * (1 - fadeOut), pointerEvents: 'none',
      }}>{t('adventure.tapToContinue')}</div>
    </div>
  );
}

function Overlay({ children }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at 50% 42%, rgba(255,250,238,0.94), rgba(240,222,190,0.97))',
      backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
      textAlign: 'center', padding: 40,
    }}>{children}</div>
  );
}

function Rune() {
  return (
    <span style={{
      display: 'inline-block', width: 7, height: 7, flex: '0 0 auto',
      borderTop: `1px solid ${PAL.goldDim}`, borderRight: `1px solid ${PAL.goldDim}`,
      transform: 'rotate(45deg)', opacity: 0.7, alignSelf: 'center',
    }} />
  );
}

function InkStat({ label, value }) {
  const UI = useUI();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      <span style={{ fontFamily: UI.sans, fontSize: 8.5, letterSpacing: 2, textTransform: 'uppercase', color: PAL.goldDim }}>{label}</span>
      <span style={{ fontFamily: UI.serif, fontSize: 21, color: PAL.parchment, fontWeight: 600, lineHeight: 1.1, marginTop: 1 }}>{value}</span>
    </div>
  );
}

function Medallion({ children, onClick, title, badge, big, active }) {
  const UI = useUI();
  const [hover, setHover] = useState(false);
  const lit = hover || active;
  return (
    <button onClick={onClick} title={title}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        position: 'relative',
        width: big ? 48 : 38, height: big ? 48 : 38,
        borderRadius: '50%',
        background: lit
          ? 'radial-gradient(circle at 32% 26%, rgba(255,246,224,0.98), rgba(246,228,196,0.92))'
          : 'radial-gradient(circle at 32% 26%, rgba(255,252,244,0.88), rgba(250,238,214,0.78))',
        backdropFilter: UI.blur, WebkitBackdropFilter: UI.blur,
        border: `1px solid ${lit ? UI.edgeLit : UI.edge}`,
        color: lit ? PAL.goldBright : PAL.gold,
        fontSize: big ? 19 : 15, cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.22s cubic-bezier(0.16,1,0.3,1)',
        transform: lit ? 'translateY(-1px)' : 'none',
        boxShadow: lit
          ? '0 0 0 5px rgba(184,134,47,0.14), 0 8px 22px rgba(110,72,28,0.20)'
          : '0 0 0 3px rgba(184,134,47,0.07), 0 5px 14px rgba(110,72,28,0.13)',
        fontFamily: UI.serif,
      }}>
      {children}
      {badge > 0 && (
        <span style={{
          position: 'absolute', top: -3, right: -3,
          background: `linear-gradient(135deg, ${PAL.goldBright}, ${PAL.gold})`,
          color: PAL.ink, fontSize: 9.5, fontWeight: 800, borderRadius: 10,
          minWidth: 17, height: 17, padding: '0 5px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: '2px solid rgba(255,250,240,0.95)',
          fontFamily: UI.sans,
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
      ctx.strokeStyle = 'rgba(184,134,47,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(184,134,47,0.26)';
      ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = t * 0.8 + i * (Math.PI / 3);
        const x = cx + Math.cos(a) * 48;
        const y = cy + Math.sin(a) * 48;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a + Math.PI / 2);
        ctx.strokeStyle = PAL.gold;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-4, -4); ctx.lineTo(4, 4);
        ctx.moveTo(4, -4); ctx.lineTo(-4, 4);
        ctx.stroke();
        ctx.restore();
      }
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 20 + pulse * 8);
      g.addColorStop(0, `rgba(212,168,67,${0.6 * pulse + 0.2})`);
      g.addColorStop(1, 'rgba(212,168,67,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={140} height={140} style={{ display: 'block', marginBottom: 24 }} />;
}

function AvatarCard({ base, onPick }) {
  const { t } = useLocale();
  const UI = useUI();
  const ref = useRef(null);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    const cvs = ref.current; if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const storedRider = (() => { try { return localStorage.getItem('adventure_rider'); } catch { return null; } })();
    const baseStyle = {
      code: base.code, style: 'broomrider',
      variant: storedRider || (base.code === 'girl' ? 'scholar' : 'seeker'),
      skin: base.code === 'girl' ? '#F4CBA4' : '#EFC098',
    };
    const trail = [];
    let ct = 0, raf;
    function anim() {
      ct += 0.016;
      ctx.clearRect(0, 0, 220, 220);
      ctx.save();
      ctx.translate(110, 132);
      ctx.scale(1.7, 1.7);
      trail.unshift({ x: -34, y: 4 });
      if (trail.length > 13) trail.pop();
      for (let i = 0; i < trail.length; i++) trail[i].x -= 1.1;
      drawCharacter(ctx, 0, 0, ct, 0, 0.28, trail, baseStyle, null, null, null, null);
      ctx.restore();
      raf = requestAnimationFrame(anim);
    }
    anim();
    return () => cancelAnimationFrame(raf);
  }, [base.code]);
  return (
    <button onClick={onPick}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        background: hover
          ? 'radial-gradient(circle at 50% 28%, rgba(255,250,236,0.96), rgba(248,232,202,0.90))'
          : 'radial-gradient(circle at 50% 28%, rgba(255,252,244,0.86), rgba(252,242,222,0.78))',
        border: `1px solid ${hover ? UI.edgeLit : UI.edge}`,
        borderRadius: 5, padding: '26px 32px 22px',
        cursor: 'pointer', color: 'inherit',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        minWidth: 208,
        transition: 'all 0.3s cubic-bezier(0.16,1,0.3,1)',
        transform: hover ? 'translateY(-5px)' : 'none',
        boxShadow: hover
          ? '0 0 0 6px rgba(184,134,47,0.12), 0 24px 54px rgba(110,72,28,0.22)'
          : '0 10px 28px rgba(110,72,28,0.15)',
      }}>
      <canvas ref={ref} width={220} height={220} style={{ display: 'block' }} />
      <div style={{ fontFamily: UI.serif, fontSize: 21, color: PAL.goldBright, fontWeight: 600, letterSpacing: 0.6 }}>{base.title_en || base.code}</div>
      <div style={{ fontFamily: UI.arabic, fontSize: 17, color: PAL.parchmentDim, direction: 'rtl' }}>{base.title_ar || base.code}</div>
      <div style={{ marginTop: 6, fontFamily: UI.sans, fontSize: 9, letterSpacing: 2.6, color: hover ? PAL.gold : PAL.goldDim, textTransform: 'uppercase', transition: 'color 0.22s' }}>{t('adventure.choose')}</div>
    </button>
  );
}
