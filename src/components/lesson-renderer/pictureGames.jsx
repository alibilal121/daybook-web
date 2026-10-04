import { uiText } from "../../lib/uiText.js";
// pictureGames.jsx — tap hotspots on an image, drag labels to pins.
import React, { useMemo, useRef, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import {
  GameShell, Empty, Tile, PrimaryBtn, GhostBtn, Stat, Media,
  makeGame, useResult, useDragDrop, useTimers, sfx, shuffle, PALETTE, themeOf,
  arr, nonEmpty, int, clamp, num, isImageUrl,
} from './gameKit';

/* ───────────── Find on the Picture (hotspot) ───────────── */
export const HotspotBlock = makeGame(function Hotspot({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.hotspot'; const theme = themeOf(type);
  const targets = arr(props.targets).filter(t => t && nonEmpty(t.label));
  const [found, setFound] = useState(new Set());
  const [attempts, setAttempts] = useState({}); // idx → tries
  const [lastMiss, setLastMiss] = useState(null);
  const [reveal, setReveal] = useState(false);
  const imgRef = useRef(null);
  const { result, finish } = useResult(onAnswer);
  const order = useMemo(() => shuffle(targets.map((_, i) => i), seed), [targets, seed]);
  const [current, setCurrent] = useState(0);

  if (!nonEmpty(props.imageUrl) || targets.length < 1) return <Empty type={type} text="Add an image and at least one target." />;

  const curIdx = order[current];
  const cur = targets[curIdx];

  const handleClick = (e) => {
    if (locked || result || !cur) return;
    const el = imgRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const dx = x - cur.x; const dy = y - cur.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const ok = dist <= (cur.r || 8);
    if (ok) {
      sfx('good');
      const next = new Set(found); next.add(curIdx); setFound(next);
      if (next.size === targets.length) {
        const totalTries = Object.values(attempts).reduce((a, b) => a + b, 0) + 1;
        finish(targets.length, targets.length + Math.max(0, totalTries - targets.length));
      } else {
        setCurrent(c => c + 1);
      }
    } else {
      sfx('bad');
      setAttempts(a => ({ ...a, [curIdx]: (a[curIdx] || 0) + 1 }));
      setLastMiss({ x, y }); setTimeout(() => setLastMiss(null), 700);
    }
  };

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<><Stat label={t('game.found')}>{found.size}/{targets.length}</Stat><Stat label={t('game.now')}>🎯 {cur ? cur.label : '—'}</Stat></>}>
      <div className="relative select-none overflow-hidden rounded-xl border-2 border-line" onClick={handleClick}>
        <img ref={imgRef} src={props.imageUrl} alt="" className="block w-full cursor-crosshair" draggable={false} />
        {targets.map((t, i) => {
          const isFound = found.has(i);
          const show = isFound || (result && reveal);
          return show ? (
            <span key={i} className="pointer-events-none absolute grid place-items-center rounded-full bg-emerald-500/25 ring-4 ring-emerald-500/60"
              style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${(t.r || 8) * 2}%`, height: `${(t.r || 8) * 2}%`, transform: 'translate(-50%, -50%)' }}>
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">{t.label}</span>
            </span>
          ) : null;
        })}
        {lastMiss && (
          <span className="pointer-events-none absolute grid h-12 w-12 place-items-center rounded-full bg-rose-500/30 ring-4 ring-rose-500 gb-ping"
            style={{ left: `${lastMiss.x}%`, top: `${lastMiss.y}%`, transform: 'translate(-50%, -50%)' }}>✗</span>
        )}
      </div>
    </GameShell>
  );
}, 'HotspotBlock');

/* ───────────── Label the Diagram (drag to pins) ───────────── */
export const LabelDiagramBlock = makeGame(function LabelDiagram({ props, onAnswer, locked, replay, seed }) {
  const { t } = useLocale();
  const type = 'custom.labelDiagram'; const theme = themeOf(type);
  const pins = arr(props.pins).filter(p => p && nonEmpty(p.label));
  const [placed, setPlaced] = useState({}); // pinIdx → labelIdx
  const [active, setActive] = useState(null);
  const [reveal, setReveal] = useState(false);
  const { result, finish } = useResult(onAnswer);
  const labels = useMemo(() => shuffle(pins.map((p, i) => ({ id: i, text: p.label })), seed), [pins, seed]);
  const dd = useDragDrop({
    theme,
    onTap: (id) => setActive(a => a === id ? null : id),
    onDrop: (labelId, pinKey) => {
      if (pinKey == null || pinKey === 'bank') return;
      setPlaced(p => {
        const n = { ...p };
        Object.keys(n).forEach(k => { if (n[k] === labelId) delete n[k]; });
        n[pinKey] = labelId; return n;
      });
      setActive(null);
    },
  });

  if (!nonEmpty(props.imageUrl) || pins.length < 1) return <Empty type={type} text="Add an image and pins." />;

  const usedLabelIds = new Set(Object.values(placed));
  const allPlaced = pins.every((_, pi) => placed[pi] != null);
  const isOk = (pi) => placed[pi] === pi; // pin N matches label N

  const tapPin = (pi) => {
    if (locked || result) return;
    if (placed[pi] != null) { setPlaced(p => { const n = { ...p }; delete n[pi]; return n; }); sfx('tap'); }
    else if (active != null) {
      setPlaced(p => {
        const n = { ...p };
        Object.keys(n).forEach(k => { if (n[k] === active) delete n[k]; });
        n[pi] = active; return n;
      });
      setActive(null); sfx('good');
    }
  };

  return (
    <GameShell type={type} title={props.title} result={result} onRetry={replay}
      onReveal={result && result.ratio < 1 && !reveal ? () => setReveal(true) : null}
      stats={<Stat label={t('game.placed')}>{Object.keys(placed).length}/{pins.length}</Stat>}
      footer={!locked && !result && (
        <PrimaryBtn theme={theme} disabled={!allPlaced}
          onClick={() => finish(pins.filter((_, pi) => isOk(pi)).length, pins.length)}>{uiText("Check answers")}</PrimaryBtn>
      )}>
      {dd.ghost}
      <div className="relative mb-4 overflow-hidden rounded-xl border-2 border-line">
        <img src={props.imageUrl} alt="" className="block w-full" draggable={false} />
        {pins.map((p, i) => {
          const labelId = placed[i];
          const labelText = labelId != null ? labels.find(l => l.id === labelId)?.text : null;
          const state = !result ? (labelText ? 'sel' : 'idle') : (isOk(i) ? 'ok' : 'bad');
          return (
            <button key={i} type="button" data-drop={i} disabled={locked || !!result}
              onClick={() => tapPin(i)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 outline-none`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <span className={`gb-tile flex min-w-[72px] items-center justify-center rounded-lg border-2 px-2 py-1 text-xs font-bold shadow ${(() => {
                if (state === 'ok') return 'border-emerald-500 bg-emerald-50 text-emerald-900';
                if (state === 'bad') return 'border-rose-500 bg-rose-50 text-rose-900';
                if (state === 'sel') return 'border-sky-500 bg-sky-50 text-sky-900';
                return 'border-dashed border-mute bg-surface text-mute';
              })()}`}>
                {labelText || `#${i + 1}`}
              </span>
            </button>
          );
        })}
      </div>
      <div data-drop="bank" className="flex flex-wrap gap-2 rounded-xl border-2 border-dashed border-line bg-paper p-3">
        {labels.filter(l => !usedLabelIds.has(l.id)).map(l => (
          <Tile key={l.id} theme={theme} state={active === l.id ? 'sel' : 'idle'}
            className="touch-none cursor-grab px-3 py-1.5 text-sm"
            onPointerDown={(e) => !locked && !result && dd.start(e, l.id, l.text)}
            onClick={(e) => { if (e.detail === 0) setActive(a => a === l.id ? null : l.id); }}>
            {l.text}
          </Tile>
        ))}
        {labels.filter(l => !usedLabelIds.has(l.id)).length === 0 && <span className="px-2 text-sm text-mute">{uiText("All labels placed ✓")}</span>}
      </div>
    </GameShell>
  );
}, 'LabelDiagramBlock');
