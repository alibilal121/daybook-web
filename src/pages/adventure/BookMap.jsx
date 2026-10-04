import { uiText } from "../../lib/uiText.js";
// BookMap.jsx — the gate map for ONE book (subject × term).
//
// Layout (scroll-only for v1 — pinch-to-zoom is deliberately deferred):
//   ┌─ Header: back, subject, progress, tree icon, focus star ─┐
//   │ ── UNIT 1 ─────────────────────── [مكتمل] ──             │
//   │   ←─ (1)──(2)──(3)──(4)──(5)──(6) ─→   horizontal track  │
//   │ ── UNIT 2 ──────────────────────────────                 │
//   │   ←─ (7)──(8)──(9) ─→                                    │
//   │                              [ Open Term 2 ]             │
//   └──────────────────────────────────────────────────────────┘
//
// Rules enforced by the backend (see gateService.js) and only VISUALISED here:
//   • Gate 1 is always open; gate N unlocks iff gate N-1 is passed.
//   • Cross-book progression is never blocked — the star is a nudge only.
//   • Unit banners are INFORMATIONAL. They gate nothing; the COMPLETE (مكتمل)
//     badge is a reward for the eye, not a lock.
//
// Two behaviours here are easy to get wrong, so they are explicit:
//   1. The character sprite sits on data.currentGateId and NOWHERE else. It is
//      never driven by "the last gate I tapped", and never by localStorage —
//      the server's currentGateId is the single source of truth.
//   2. Replaying an already-passed gate PANS THE CAMERA to that gate and
//      leaves the character standing on currentGateId. See focusGate().

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Lock, Check, Star, Play, ListTree, ChevronRight } from 'lucide-react';
import { adventureApi } from '../../api/adventure';
import { useLocale } from '../../contexts/LocaleContext';

// Tile geometry — shared by the track and by the sprite's absolute placement,
// so the character can never drift off the tile it is supposed to stand on.
export const TILE = 64;      // tile diameter in px
export const TILE_GAP = 28;  // horizontal gap between tiles

export default function BookMap() {
  const { bookId } = useParams();
  const nav = useNavigate();
  const { lang } = useLocale();
  const isAr = lang === 'ar';

  const [data, setData] = useState(null);
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  // The gate the CAMERA is looking at. It starts as the current gate and
  // changes when the student previews a replayable gate. It deliberately does
  // NOT move the character — see the comment on focusGate().
  const [focusedGateId, setFocusedGateId] = useState(null);

  const tileRefs = useRef(new Map());   // lesson_id → tile DOM node
  const didInitialScroll = useRef(false);

  useEffect(() => {
    if (!bookId) return;
    let alive = true;
    setLoading(true);
    didInitialScroll.current = false;

    adventureApi.bookGates(bookId)
      .then(d => {
        if (!alive) return;
        setData(d);
        setErr(null);
        // The character's home is the server's current gate. Always.
        setFocusedGateId(d.currentGateId || null);
      })
      .catch(e => { if (alive) setErr(e?.response?.data?.error || e?.message || 'Failed to load'); })
      .finally(() => { if (alive) setLoading(false); });

    adventureApi.getMyAvatar().then(a => { if (alive) setAvatar(a); }).catch(() => {});
    return () => { alive = false; };
  }, [bookId]);

  // Group gates under their unit banner, preserving the server's ordering
  // (unit rank → lesson rank → code). Lessons with no unit fall into a
  // trailing group so none of them can silently disappear from the map.
  const gateGroups = useMemo(() => {
    if (!data) return [];
    const byUnit = new Map(data.units.map(u => [u.id, []]));
    const orphans = [];
    for (const g of data.gates) {
      if (g.unit_id && byUnit.has(g.unit_id)) byUnit.get(g.unit_id).push(g);
      else orphans.push(g);
    }
    const groups = data.units
      .map(u => ({ unit: u, gates: byUnit.get(u.id) || [] }))
      .filter(g => g.gates.length > 0);
    if (orphans.length) {
      groups.push({
        unit: {
          id: '_orphan',
          title_en: 'More',
          title_ar: 'المزيد',
          gate_count: orphans.length,
          passed_count: orphans.filter(g => g.passed).length,
          complete: orphans.every(g => g.passed),
        },
        gates: orphans,
      });
    }
    return groups;
  }, [data]);

  /**
   * Pan the camera to a gate WITHOUT moving the character.
   *
   * This is the replay case: the student taps a gate they have already passed
   * that is not their current gate. The character must stay anchored on
   * data.currentGateId — it is the server's notion of where they are, and
   * replaying old content does not move them backwards. So the only thing
   * that changes is which tile is centred in its scroller.
   */
  const focusGate = useCallback((gate) => {
    setFocusedGateId(gate.lesson_id);          // camera only — never the sprite
    const node = tileRefs.current.get(gate.lesson_id);
    if (node && node.scrollIntoView) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, []);

  // On first paint, bring the character's gate into view. `block: 'nearest'`
  // keeps the page from jumping when the gate is already visible.
  useLayoutEffect(() => {
    if (!data || didInitialScroll.current) return;
    const node = data.currentGateId && tileRefs.current.get(data.currentGateId);
    if (node && node.scrollIntoView) {
      node.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
    }
    didInitialScroll.current = true;
  }, [data]);

  const openGate = (gate) => {
    if (!gate.unlocked && !gate.passed) {
      const prev = gate.blockedBy
        ? (isAr ? gate.blockedBy.title_ar : gate.blockedBy.title_en) || gate.blockedBy.title_ar
        : null;
      toast.info(
        prev
          ? (isAr ? `اجتز "${prev}" أولاً` : `Pass "${prev}" to unlock`)
          : (isAr ? 'أكمل البوابة السابقة أولاً' : 'Pass the previous gate first')
      );
      return;
    }

    // Replaying a passed gate that is NOT the current one: pan the camera
    // there first and let the student confirm, so a stray tap never yanks
    // them out of the map. The character does not move either way.
    if (gate.passed && gate.lesson_id !== data.currentGateId && gate.lesson_id !== focusedGateId) {
      focusGate(gate);
      return;
    }

    // The gate experience is: the 19-block lesson teaches, then the arcade
    // round checks. Lesson.jsx forwards to /adventure/gate/... on finish.
    nav(`/adventure/gate/${gate.lesson_id}?book=${bookId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-mute text-sm">
        {isAr ? 'جارٍ تحميل الخريطة…' : uiText("Loading map…")}
      </div>
    );
  }
  if (err || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-slate text-sm">
        <div>{err || (isAr ? 'لم يتم العثور على الكتاب' : uiText("Book not found"))}</div>
        <button onClick={() => nav('/adventure')} className="text-xs text-emerald-700 hover:underline">
          {isAr ? 'العودة إلى العالم' : uiText("Back to world")}
        </button>
      </div>
    );
  }

  const { book, progress, balance, next_term: nextTerm } = data;
  const pct = Math.round((progress.percent || 0) * 100);
  const title = (isAr ? book.subject_name_ar : book.subject_name_en)
    || book.subject_name_ar || book.title_ar || book.title_en;
  const termLabel = isAr ? book.term_name_ar : book.term_name_en;

  return (
    <div className="min-h-screen bg-paper pb-28">
      {/* ── Header ── */}
      <div className="sticky top-0 z-30 bg-surface border-b border-line px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => nav('/adventure')}
          className="p-1.5 -my-1.5 rounded-lg hover:bg-raised transition"
          aria-label={isAr ? 'رجوع' : uiText("Back")}
        >
          <ArrowLeft size={20} className="text-slate" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-ink truncate">
            {title}{termLabel ? <span className="text-mute font-normal"> · {termLabel}</span> : null}
          </div>
          <div className="text-xs text-slate">
            {isAr
              ? `${progress.passed} من ${progress.total} · ${pct}%`
              : `${progress.passed} / ${progress.total} passed · ${pct}%`}
          </div>
        </div>
        {balance?.is_target && (
          <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded shrink-0">
            <Star size={11} className="fill-amber-500 text-amber-500" />
            {isAr ? 'ركّز' : uiText("Focus")}
          </span>
        )}
        </div>

      {/* ── Progress bar ── */}
      <div className="px-4 pt-4">
        <div className="h-1.5 bg-line rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.max(pct, 0)}%`, background: book.subject_color || '#10b981' }}
          />
        </div>
      </div>

      {/* ── Unit bands ── */}
      <div className="py-6 space-y-9">
        {gateGroups.map(({ unit, gates }) => (
          <UnitBand
            key={unit.id}
            unit={unit}
            gates={gates}
            isAr={isAr}
            avatar={avatar}
            currentGateId={data.currentGateId}
            focusedGateId={focusedGateId}
            accent={book.subject_color || '#10b981'}
            registerTile={(id, node) => {
              if (node) tileRefs.current.set(id, node);
              else tileRefs.current.delete(id);
            }}
            onGateTap={openGate}
          />
        ))}

        {gateGroups.length === 0 && (
          <div className="text-center text-sm text-mute py-12">
            {isAr ? 'لا توجد دروس في هذا الكتاب بعد.' : uiText("No lessons in this book yet.")}
          </div>
        )}
      </div>

      {/* ── Open Term 2 ──
          A term is a visual label, not a gate: term 2 is simply a separate
          book with its own door. The door appears once term 1 is at least
          half complete — nothing about term 1 is locked by it. */}
      {nextTerm && (
        <div className="px-4 pb-6">
          {nextTerm.unlocked ? (
            <button
              onClick={() => nav(`/adventure/book/${nextTerm.id}`)}
              className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-emerald-300 bg-emerald-50 hover:bg-emerald-100 transition px-4 py-3.5 text-emerald-800 font-semibold text-sm"
            >
              {isAr
                ? `افتح ${nextTerm.term_name_ar || 'الفصل الثاني'}`
                : `Open ${nextTerm.term_name_en || 'Term 2'}`}
              <ChevronRight size={16} className={isAr ? 'rotate-180' : ''} />
            </button>
          ) : (
            <div className="w-full flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface px-4 py-3.5 text-mute text-xs">
              <Lock size={13} />
              {isAr
                ? `أكمل ${Math.round(nextTerm.unlock_percent * 100)}٪ من هذا الفصل لفتح ${nextTerm.term_name_ar || 'الفصل الثاني'}`
                : `Reach ${Math.round(nextTerm.unlock_percent * 100)}% of this term to open ${nextTerm.term_name_en || 'Term 2'}`}
            </div>
          )}
        </div>
      )}

      {/* ── Footer hint ── */}
      <div className="px-4 pb-4 text-center text-[11px] text-mute">
        {balance?.is_target
          ? (isAr
              ? '⭐ هذا الكتاب متأخر — إكماله يوازن تقدمك.'
              : uiText("⭐ This book is behind — finishing it will balance your progress."))
          : (isAr
              ? 'واصل. كل بوابة تبني على ما قبلها.'
              : uiText("Keep going. Every gate builds on the last."))}
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────
 *  One unit: an informational banner + a horizontal track of gates.
 * ──────────────────────────────────────────────────────────────── */
export function UnitBand({
  unit, gates, isAr, avatar, currentGateId, focusedGateId,
  accent, registerTile, onGateTap,
}) {
  const scrollerRef = useRef(null);
  const unitTitle = (isAr ? unit.title_ar : unit.title_en) || unit.title_ar || unit.title_en || 'Unit';

  // Does the character stand in THIS unit? Only one unit can own the sprite.
  const characterIndex = gates.findIndex(g => g.lesson_id === currentGateId);

  return (
    <section>
      {/* ── Unit banner — informational only, gates nothing ── */}
      <div className="flex items-center gap-3 mb-4 px-4">
        <div className="text-[11px] font-bold uppercase tracking-widest text-slate truncate">
          {unitTitle}
        </div>
        {unit.complete && (
          <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 border border-emerald-200 px-1.5 py-0.5 rounded shrink-0">
            <Check size={9} strokeWidth={3} />
            {isAr ? 'مكتمل' : uiText("COMPLETE")}
          </span>
        )}
        <div className="flex-1 h-px bg-line" />
        <div className="text-[10px] font-medium text-mute shrink-0">
          {unit.passed_count ?? gates.filter(g => g.passed).length} / {unit.gate_count ?? gates.length}
        </div>
      </div>

      {/* ── Horizontal gate track ──
          Scroll-only for v1: no pinch-to-zoom, no transform scaling.
          touch-action stays on the browser so the native scroller does the
          work and the page keeps its normal vertical scroll. */}
      <div
        ref={scrollerRef}
        className="overflow-x-auto overflow-y-visible px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div
          className="relative flex items-end"
          style={{ gap: TILE_GAP, paddingTop: 46, paddingBottom: 8 }}
        >
          {gates.map((gate, i) => {
            const isCurrent = gate.lesson_id === currentGateId;
            return (
              <GateTile
                key={gate.lesson_id}
                gate={gate}
                isCurrent={isCurrent}
                isFocused={gate.lesson_id === focusedGateId && !isCurrent}
                accent={accent}
                isAr={isAr}
                showCharacter={i === characterIndex}
                avatar={avatar}
                connectorBefore={i > 0 ? gates[i - 1] : null}
                registerTile={registerTile}
                onTap={() => onGateTap(gate)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────────────────────────────────────────
 *  One gate tile.
 *
 *  Stacking, as specified:
 *    • passed gates render BEHIND        (z-index 1)
 *    • locked gates render IN FRONT      (z-index 3)
 *    • the current gate sits between     (z-index 2)
 *    • the character always wins         (z-index 10)
 *  The character is drawn by the tile that matches currentGateId, which is
 *  what keeps it pinned exactly to that gate rather than to a tapped one.
 * ──────────────────────────────────────────────────────────────── */
export function GateTile({
  gate, isCurrent, isFocused, accent, isAr, showCharacter, avatar,
  connectorBefore, registerTile, onTap,
}) {
  let tone, icon, z;
  if (gate.passed) {
    tone = 'bg-emerald-500 border-emerald-600 text-white shadow-emerald-200';
    icon = <Check size={18} strokeWidth={3} className="text-white" />;
    z = 1;                                  // passed → behind
  } else if (isCurrent || gate.unlocked) {
    tone = 'bg-amber-400 border-amber-500 text-amber-950 shadow-amber-200';
    icon = <Play size={15} className="text-amber-900 fill-amber-900" />;
    z = 2;                                  // current → between
  } else {
    tone = 'bg-line border-line text-mute shadow-zinc-100';
    icon = <Lock size={15} className="text-mute" />;
    z = 3;                                  // locked → in front
  }

  const label = (isAr ? gate.title_ar : gate.title_en) || gate.title_ar || gate.title_en || `Gate ${gate.index}`;

  return (
    <div className="relative shrink-0 flex flex-col items-center" style={{ zIndex: z }}>
      {/* Connector rail to the previous tile — green once crossed. */}
      {connectorBefore && (
        <span
          aria-hidden
          className="absolute top-1/2 rounded-full"
          style={{
            width: TILE_GAP + 4,
            height: 4,
            insetInlineStart: -(TILE_GAP + 2),
            marginTop: -2,
            background: connectorBefore.passed && gate.passed ? '#10b981'
              : connectorBefore.passed ? '#fbbf24'
              : '#e4e4e7',
            zIndex: 0,
          }}
        />
      )}

      {/* The character. Rendered by the currentGateId tile and no other, so it
          is positioned exactly on that gate. Replaying elsewhere never
          re-parents it — the camera moves instead. */}
      {showCharacter && (
        <div
          className="absolute left-1/2 -translate-x-1/2 pointer-events-none select-none"
          style={{ bottom: TILE + 10, zIndex: 10 }}
        >
          <CharacterSprite avatar={avatar} isAr={isAr} />
        </div>
      )}

      <button
        ref={node => registerTile(gate.lesson_id, node)}
        onClick={onTap}
        title={label}
        aria-label={`${isAr ? 'بوابة' : uiText("Gate")} ${gate.index}: ${label}`}
        aria-current={isCurrent ? 'step' : undefined}
        className={`relative rounded-full border-[3px] flex flex-col items-center justify-center
                    transition shadow-lg ${tone}
                    ${isCurrent && !gate.passed ? 'animate-pulse ring-4 ring-amber-200' : ''}
                    ${isFocused ? 'ring-4 ring-sky-300' : ''}
                    ${gate.unlocked || gate.passed ? 'hover:scale-105 cursor-pointer' : 'cursor-not-allowed'}`}
        style={{ width: TILE, height: TILE, zIndex: 1 }}
      >
        {/* The soft nudge toward the book that is furthest behind. It never
            locks or unlocks anything. */}
        {gate.starred && !gate.passed && (
          <Star size={14} className="absolute -top-1.5 -right-1.5 fill-amber-400 text-amber-500 drop-shadow" />
        )}
        <span className="text-[15px] font-extrabold leading-none">{gate.index}</span>
        <span className="mt-0.5">{icon}</span>
      </button>

      <div className="mt-1.5 w-[84px] text-center text-[10px] leading-tight text-slate line-clamp-2">
        {label}
      </div>
    </div>
  );
}

/** The student's avatar, or a neutral marker when they have not picked one. */
export function CharacterSprite({ avatar, isAr }) {
  const src = avatar?.base_sprite || avatar?.preview_url || null;
  return (
    <div className="flex flex-col items-center drop-shadow-md">
      {src ? (
        <img
          src={src}
          alt={isAr ? 'شخصيتك' : uiText("Your character")}
          className="w-10 h-10 object-contain"
          style={{ imageRendering: 'pixelated' }}
        />
      ) : (
        <div className="w-9 h-9 rounded-full bg-surface border-2 border-amber-400 flex items-center justify-center text-lg">
          🧑‍🎓
        </div>
      )}
      {/* Little pointer so it reads as "standing on this tile". */}
      <div
        aria-hidden
        className="w-0 h-0"
        style={{
          borderLeft: '5px solid transparent',
          borderRight: '5px solid transparent',
          borderTop: '6px solid #f59e0b',
        }}
      />
    </div>
  );
}
