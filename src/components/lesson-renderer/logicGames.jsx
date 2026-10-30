import { uiText } from "../../lib/uiText.js";
// logicGames.jsx — put in order, group sort, odd one out, memory match.
import React, { useMemo, useState, useRef } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import {
  GameShell, Empty, Tile, PrimaryBtn, GhostBtn, Stat, Media,
  makeGame, useResult, useDragDrop, useTimers, sfx, shuffle, PALETTE, themeOf,
  arr, nonEmpty, int, clamp, norm, isImageUrl,
} from './gameKit';

/* ───────────── Put in Order (drag to sequence) ───────────── */
export const SortOrderBlock = makeGame(function SortOrder({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.sortOrder'; const theme = themeOf(type);
  const correctOrder = arr(props.items).filter(nonEmpty);
  const [items, setItems] = useState(() => shuffle(
    correctOrder.map((t, i) => ({ id: i, text: t })),
    seed,
  ));
  const [reveal, setReveal] = useState(false);
  const { result, finish } = useResult(onAnswer);
  const drag = useRef(null);

  const swap = (from, to) => {
    setItems((prev) => {
      const next = prev.slice();
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const onDragStart = (e, idx) => {
    if (locked || result) return;
    drag.current = idx;
    e.dataTransfer.effectAllowed = 'move';
    sfx('tap');
  };
  const onDragOver = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };
  const onDrop = (e, idx) => {
    e.preventDefault();
    if (drag.current == null || drag.current === idx) return;
    swap(drag.current, idx);
    drag.current = null;
    sfx('tap');
  };

  if (correctOrder.length < 2) return <Empty type={type} text="Add 2+ items in the correct order." />;

  const check = () => {
    let good = 0;
    items.forEach((it, i) => { if (it.id === i) good += 1; });
    finish(good, correctOrder.length);
  };

  const rightPlace = (it, i) => it.id === i;

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      footer={!locked && !result && (
        <>
          <PrimaryBtn theme={theme} onClick={check}>{t('lesson.checkOrder')}</PrimaryBtn>
          <span className="text-sm text-slate">{t('lesson.dragToReorder')}</span>
        </>
      )}>
      {props.instruction && <p className="mb-3 text-sm text-slate" dir="auto">{props.instruction}</p>}
      <ul className="space-y-2">
        {items.map((it, i) => {
          const cls = !result
            ? 'border-line bg-surface'
            : rightPlace(it, i)
              ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
              : 'border-rose-500 bg-rose-50 text-rose-900';
          return (
            <li key={it.id} draggable={!locked && !result}
              onDragStart={(e) => onDragStart(e, i)}
              onDragOver={onDragOver}
              onDrop={(e) => onDrop(e, i)}
              className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 cursor-grab active:cursor-grabbing ${cls}`}>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-raised text-sm font-bold tabular-nums text-ink">{i + 1}</span>
              <span className="flex-1 text-base font-medium" dir="auto">{it.text}</span>
              <button type="button" aria-label={`${t('lesson.moveUp')}: ${it.text}`} disabled={locked || !!result || i === 0} onClick={() => swap(i, i - 1)}>↑</button>
              <button type="button" aria-label={`${t('lesson.moveDown')}: ${it.text}`} disabled={locked || !!result || i === items.length - 1} onClick={() => swap(i, i + 1)}>↓</button>
              <svg viewBox="0 0 24 24" width="18" height="18" className="text-mute" aria-hidden="true">
                <circle cx="9" cy="6" r="1.5" fill="currentColor" /><circle cx="15" cy="6" r="1.5" fill="currentColor" />
                <circle cx="9" cy="12" r="1.5" fill="currentColor" /><circle cx="15" cy="12" r="1.5" fill="currentColor" />
                <circle cx="9" cy="18" r="1.5" fill="currentColor" /><circle cx="15" cy="18" r="1.5" fill="currentColor" />
              </svg>
            </li>
          );
        })}
      </ul>
    </GameShell>
  );
}, 'SortOrderBlock');

/* ───────────── Group Sort (assign to buckets) ───────────── */
export const CategorizeBlock = makeGame(function Categorize({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.categorize'; const theme = themeOf(type);
  const groups = arr(props.groups).filter(g => g && nonEmpty(g.name) && arr(g.items).filter(nonEmpty).length > 0);
  const allItems = useMemo(() => shuffle(
    groups.flatMap((g, gi) => arr(g.items).filter(nonEmpty).map((t, ii) => ({ id: gi + '-' + ii, text: t, group: gi }))),
    seed,
  ), [groups, seed]);
  const [placed, setPlaced] = useState({}); // itemId → groupIdx
  const [dragging, setDragging] = useState(null);
  const [active, setActive] = useState(null);
  const [reveal, setReveal] = useState(false);
  const { result, finish } = useResult(onAnswer);
  const dd = useDragDrop({
    theme,
    onTap: (id) => { setActive(a => a === id ? null : id); },
    onDrop: (id, groupKey) => {
      if (groupKey == null || groupKey === 'bank') return;
      setPlaced(p => ({ ...p, [id]: parseInt(groupKey, 10) }));
      setActive(null);
    },
  });
  if (groups.length < 2) return <Empty type={type} text="Add 2+ groups with items." />;

  const placeItem = (itemId, groupIdx) => {
    setPlaced(p => ({ ...p, [itemId]: groupIdx }));
    setActive(null);
  };

  const unplace = (itemId) => {
    setPlaced(p => { const n = { ...p }; delete n[itemId]; return n; });
  };

  const isOk = (item) => placed[item.id] === item.group;
  const allPlaced = allItems.every(it => placed[it.id] != null);
  const check = () => finish(allItems.filter(isOk).length, allItems.length);

  const bankItems = allItems.filter(it => placed[it.id] == null);

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<Stat label={t('game.placed')}>{allItems.length - bankItems.length}/{allItems.length}</Stat>}
      footer={!locked && !result && (
        <>
          <PrimaryBtn theme={theme} disabled={!allPlaced} onClick={check}>{t('lesson.checkAnswers')}</PrimaryBtn>
          <span className="text-sm text-slate">{t('lesson.dragToGroup')}</span>
        </>
      )}>
      {dd.ghost}
      <div className="mb-4 flex flex-wrap gap-2 rounded-xl border-2 border-dashed border-line bg-paper p-3 min-h-[3rem]" data-drop="bank" dir="auto">
        {bankItems.map(it => {
          const hot = active === it.id || dd.over === 'bank';
          return (
            <Tile key={it.id} theme={theme} state={hot ? 'sel' : 'idle'}
              className="touch-none cursor-grab px-3 py-1.5 text-base"
              onPointerDown={(e) => !locked && !result && dd.start(e, it.id, it.text)}
              onClick={(e) => { if (e.detail === 0) setActive(a => a === it.id ? null : it.id); }}>
              {it.text}
            </Tile>
          );
        })}
        {bankItems.length === 0 && <span className="px-2 text-sm text-mute">{uiText("All items placed ✓")}</span>}
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(groups.length, 3)}, minmax(0, 1fr))` }}>
        {groups.map((g, gi) => {
          const inGroup = allItems.filter(it => placed[it.id] === gi);
          const hot = dd.over === String(gi);
          return (
            <div key={gi} data-drop={gi}
              className={`rounded-xl border-2 p-3 min-h-[120px] ${hot ? 'ring-4 ring-offset-1' : ''}`}
              style={{
                borderColor: PALETTE[gi % PALETTE.length] + '55',
                background: PALETTE[gi % PALETTE.length] + '10',
                ...(hot ? { '--tw-ring-color': PALETTE[gi % PALETTE.length] } : {}),
              }}
              onClick={() => active && placeItem(active, gi)}
            >
              <div className="mb-2 text-sm font-bold" style={{ color: PALETTE[gi % PALETTE.length] }} dir="auto">{g.name}</div>
              <ul className="space-y-1.5">
                {inGroup.map(it => {
                  const good = !result ? null : (it.group === gi);
                  const cls = !result
                    ? 'border-line bg-surface'
                    : good
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : 'border-rose-500 bg-rose-50 text-rose-900';
                  return (
                    <li key={it.id}>
                      <button type="button" disabled={locked || !!result} onClick={() => unplace(it.id)}
                        className={`w-full rounded-lg border-2 px-2.5 py-1.5 text-start text-sm font-medium outline-none ${cls}`} dir="auto">
                        {it.text}
                        {result && !good && <span className="ms-2 text-xs opacity-70">→ {groups[it.group].name}</span>}
                      </button>
                    </li>
                  );
                })}
                {inGroup.length === 0 && <li className="px-2 text-xs text-mute">{t('lesson.dropHere')}</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </GameShell>
  );
}, 'CategorizeBlock');

/* ───────────── Odd One Out ───────────── */
export const OddOneOutBlock = makeGame(function OddOneOut({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.oddOneOut'; const theme = themeOf(type);
  const rounds = arr(props.rounds).filter(r => r && arr(r.items).filter(nonEmpty).length >= 3);
  const [ri, setRi] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const timers = useTimers();
  const { result, finish } = useResult(onAnswer);
  const cur = rounds[ri];
  const ordered = useMemo(() => {
    if (!cur) return [];
    return shuffle(arr(cur.items).map((t, i) => ({ text: t, origIdx: i })), seed + ri * 7919);
  }, [cur, seed, ri]);
  if (!rounds.length) return <Empty type={type} text="Add rounds with 3+ items." />;
  const correctIdx = 0; // first item is the odd one
  const isOdd = (i) => ordered[i].origIdx === correctIdx;

  const choose = (i) => {
    if (picked != null || result) return;
    setPicked(i);
    const ok = isOdd(i);
    sfx(ok ? 'good' : 'bad');
    if (ok) setScore(s => s + 1);
    timers.set(() => {
      if (ri + 1 >= rounds.length) finish(ok ? score + 1 : score, rounds.length);
      else { setRi(ri + 1); setPicked(null); }
    }, 1500);
  };

  const cls = (i) => {
    if (picked == null) return 'border-line bg-surface hover:border-line';
    if (isOdd(i)) return 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-4 ring-emerald-200';
    if (picked === i) return 'border-rose-500 bg-rose-50 text-rose-900';
    return 'opacity-40 border-line';
  };

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      stats={<><Stat label={t('game.round')}>{ri + 1}/{rounds.length}</Stat><Stat label={t('game.score')}>★ {score}</Stat></>}>
      <p className="mb-4 text-center text-base text-slate" dir="auto">{uiText("Tap the one that doesn't belong.")}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
        {ordered.map((o, i) => (
          <button key={i} type="button" disabled={locked || !!result || picked != null} onClick={() => choose(i)}
            className={`gb-tile rounded-xl border-2 px-4 py-5 text-center text-lg font-semibold outline-none transition ${cls(i)} focus-visible:ring-4 ${theme.ring}`}
            dir="auto">
            {o.text}
          </button>
        ))}
      </div>
      {picked != null && cur.why && (
        <p className="gb-pop mt-4 rounded-xl bg-paper p-4 text-sm text-ink" dir="auto">
          <strong>{uiText("Why:")}</strong> {cur.why}
        </p>
      )}
    </GameShell>
  );
}, 'OddOneOutBlock');

/* ───────────── Memory Match ───────────── */
export const MemoryBlock = makeGame(function Memory({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.memory'; const theme = themeOf(type);
  const pairs = arr(props.pairs).filter(p => p && nonEmpty(p.a) && nonEmpty(p.b));
  const [open, setOpen] = useState([]); // indices currently flipped (max 2)
  const [matched, setMatched] = useState(new Set()); // pair indices matched
  const [attempts, setAttempts] = useState(0);
  const timers = useTimers();
  const { result, finish } = useResult(onAnswer);

  const deck = useMemo(() => shuffle(
    pairs.flatMap((p, pi) => [
      { id: `${pi}-a`, text: p.a, pair: pi },
      { id: `${pi}-b`, text: p.b, pair: pi },
    ]),
    seed,
  ), [pairs, seed]);

  if (pairs.length < 2) return <Empty type={type} text="Add 2+ pairs." />;

  const flip = (i) => {
    if (result || locked) return;
    if (open.includes(i) || matched.has(deck[i].pair)) return;
    if (open.length === 2) return;
    sfx('tap');
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      setAttempts(a => a + 1);
      const [i1, i2] = next;
      if (deck[i1].pair === deck[i2].pair) {
        sfx('good');
        timers.set(() => {
          setMatched(m => { const n = new Set(m); n.add(deck[i1].pair); return n; });
          setOpen([]);
        }, 500);
      } else {
        sfx('bad');
        timers.set(() => setOpen([]), 900);
      }
    }
  };

  // Auto-finish when all pairs matched
  if (matched.size === pairs.length && !result) {
    // Defer to avoid setState during render
    timers.set(() => finish(pairs.length, pairs.length, { note: `${attempts} attempts` }), 400);
  }

  const isUp = (i) => open.includes(i) || matched.has(deck[i].pair);

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      stats={<><Stat label={t('game.pairs')}>{matched.size}/{pairs.length}</Stat><Stat label={t('game.tries')}>{attempts}</Stat></>}>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
        {deck.map((c, i) => {
          const up = isUp(i);
          return (
            <button key={c.id} type="button" disabled={locked || !!result || up}
              onClick={() => flip(i)}
              className={`gb-persp relative aspect-[4/3] w-full outline-none`}
              aria-label={up ? c.text : uiText("Hidden card")}>
              <span className={`gb-card absolute inset-0 ${up ? 'is-open' : ''}`}>
                {/* back (face down) */}
                <span className="gb-face absolute inset-0 grid place-items-center rounded-xl border-2 border-line bg-gradient-to-br from-zinc-100 to-zinc-200">
                  <svg viewBox="0 0 24 24" width="32" height="32" className="text-mute" aria-hidden="true">
                    <path fill="currentColor" d="M12 2 3 7v10l9 5 9-5V7z" opacity=".3" />
                    <path fill="currentColor" d="M12 7 7 10v4l5 3 5-3v-4z" />
                  </svg>
                </span>
                {/* front (face up) */}
                <span className="gb-face gb-face-front grid place-items-center rounded-xl border-2 border-sky-500 bg-surface p-2 text-center">
                  {isImageUrl(c.text)
                    ? <img src={c.text} alt="" className="max-h-full max-w-full object-contain" draggable={false} />
                    : <span className="text-sm font-semibold text-ink" dir="auto">{c.text}</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </GameShell>
  );
}, 'MemoryBlock');
