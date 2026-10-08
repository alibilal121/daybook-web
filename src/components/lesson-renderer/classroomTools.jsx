import { uiText } from "../../lib/uiText.js";
import React, { useMemo, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import {
  GameShell, Empty, Tile, PrimaryBtn, Stat,
  makeGame, useTimers, sfx, PALETTE, themeOf,
  arr, nonEmpty, isImageUrl,
} from './gameKit';

export const SpinWheelBlock = makeGame(function SpinWheel({ props, locked, replay }) {
  const { t } = useLocale();
  const type = 'custom.spinWheel'; const theme = themeOf(type);
  const segs = arr(props.segments).filter(nonEmpty);
  const removeAfter = !!props.removeAfterSpin;
  const [removed, setRemoved] = useState(new Set());
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState(null);
  const timers = useTimers();
  const active = useMemo(() => segs.map((s, i) => ({ s, i })).filter(x => !removed.has(x.i)), [segs, removed]);
  if (segs.length < 2) return <Empty type={type} text="Add 2+ segments." />;

  const spin = () => {
    if (spinning || locked || !active.length) return;
    setSpinning(true); setPicked(null);
    const pickIdx = Math.floor(Math.random() * active.length);
    const segAngle = 360 / active.length;
    const target = 360 - (pickIdx * segAngle + segAngle / 2);
    const total = 360 * 4 + target;
    setRotation(r => r + total);
    timers.set(() => {
      setPicked(active[pickIdx]);
      setSpinning(false);
      sfx('win');
      if (removeAfter) setRemoved(prev => new Set(prev).add(active[pickIdx].i));
    }, 4200);
  };

  const size = 300; const cx = size / 2; const cy = size / 2; const r = size / 2 - 8;
  const n = active.length || 1;
  const arc = (i) => {
    const a0 = (i * 360 / n - 90) * Math.PI / 180;
    const a1 = ((i + 1) * 360 / n - 90) * Math.PI / 180;
    const x0 = cx + r * Math.cos(a0); const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1); const y1 = cy + r * Math.sin(a1);
    return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`;
  };

  return (
    <GameShell type={type} title={props.title} onRetry={replay}>
      <div className="flex flex-col items-center gap-5">
        <div className="relative" style={{ width: size, height: size }}>
          <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0"
            style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? 'transform 4s cubic-bezier(.2,.7,.1,1)' : 'none' }}>
            {active.map((x, i) => <path key={i} d={arc(i)} fill={PALETTE[x.i % PALETTE.length]} stroke="#fff" strokeWidth="2" />)}
            {active.map((x, i) => {
              const a = ((i + 0.5) * 360 / n - 90) * Math.PI / 180;
              return <text key={`t${i}`} x={cx + r * 0.65 * Math.cos(a)} y={cy + r * 0.65 * Math.sin(a)}
                textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="700" fill="#fff">
                {String(x.s).slice(0, 14)}</text>;
            })}
          </svg>
          <div className="absolute left-1/2 top-0 -translate-x-1/2" style={{ zIndex: 2 }}>
            <div style={{ width: 0, height: 0, borderLeft: '10px solid transparent', borderRight: '10px solid transparent', borderTop: '20px solid #0f172a' }} />
          </div>
        </div>
        {picked && !spinning ? (
          <div className="gb-pop rounded-xl bg-amber-50 px-6 py-4 text-center">
            <div className="text-2xl font-bold text-amber-900" dir="auto">{picked.s}</div>
            <div className="mt-2"><PrimaryBtn theme={theme} onClick={spin}>{t('lesson.spinAgain')}</PrimaryBtn></div>
          </div>
        ) : (
          <PrimaryBtn theme={theme} onClick={spin} disabled={spinning || locked || !active.length}>
            {spinning ? uiText("Spinning…") : active.length ? uiText("Spin") : uiText("Done")}
          </PrimaryBtn>
        )}
      </div>
    </GameShell>
  );
}, 'SpinWheelBlock');

export const MysteryBoxesBlock = makeGame(function MysteryBoxes({ props, locked, replay }) {
  const { t } = useLocale();
  const type = 'custom.mysteryBoxes'; const theme = themeOf(type);
  // Support both plain strings AND {label, reveal} objects
  const boxes = arr(props.boxes).filter(b => {
    if (!b) return false;
    if (typeof b === 'string') return b.trim().length > 0;
    if (typeof b === 'object') return Boolean((b.label && String(b.label).trim()) || (b.reveal && String(b.reveal).trim()));
    return false;
  });
  const [opened, setOpened] = useState(new Set());
  const [cur, setCur] = useState(null);
  if (!boxes.length) return <Empty type={type} text="Add 1+ box contents." />;
  const open = (i) => {
    if (locked || opened.has(i)) return;
    sfx('pop');
    setOpened(prev => new Set(prev).add(i));
    setCur(i);
  };
  const labelOf = (b) => (typeof b === 'string' ? null : (b.label || null));
  const revealOf = (b) => (typeof b === 'string' ? b : (b.reveal || ''));
  return (
    <GameShell type={type} title={props.title} onRetry={replay}
      stats={<Stat label={t('game.opened')}>{opened.size}/{boxes.length}</Stat>}>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {boxes.map((c, i) => {
          const o = opened.has(i);
          const lbl = labelOf(c);
          return (
            <button key={i} type="button" disabled={locked || o} onClick={() => open(i)}
              className={`gb-tile flex aspect-square items-center justify-center rounded-2xl border-2 p-2 text-center text-sm font-bold ${o ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-violet-200 bg-gradient-to-br from-violet-50 to-fuchsia-50 hover:scale-105'}`}>
              {o ? '\u2713' : (lbl || `#${i + 1}`)}
            </button>
          );
        })}
      </div>
      {cur != null && (
        <div className="gb-pop mt-5 rounded-2xl border-2 border-violet-200 bg-violet-50 p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-violet-600">
            {labelOf(boxes[cur]) || `Box #${cur + 1}`}
          </div>
          <div className="mt-2 text-xl font-semibold text-violet-900" dir="auto">
            {isImageUrl(revealOf(boxes[cur]))
              ? <img src={revealOf(boxes[cur])} alt="" className="max-h-60 rounded-lg" />
              : revealOf(boxes[cur])}
          </div>
          <button type="button" onClick={() => setCur(null)} className="mt-4 text-sm text-violet-600">{t('common.close')}</button>
        </div>
      )}
    </GameShell>
  );
}, 'MysteryBoxesBlock');
