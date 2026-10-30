import { useEffect, useId, useState } from 'react';
import { uiText } from '../../lib/uiText.js';

const EVENT = 'erydu:lesson-reading-size';
const valid = value => Number.isInteger(value) && value >= 70 && value <= 130;
function key() {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return 'erydu:lesson-reading-scale' + (user?.id ? ':' + user.id : '');
  } catch { return 'erydu:lesson-reading-scale'; }
}
function read() {
  try {
    const value = Number(localStorage.getItem(key()));
    if (valid(value)) return value;
  } catch {}
  const native = window.__eryduReadingSizeConfig?.percent;
  return valid(native) ? native : 100;
}
function change(value) {
  const percent = Number(value);
  if (!valid(percent)) return;
  try { localStorage.setItem(key(), String(percent)); } catch {}
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { percent } }));
  // Flutter only transports the preference; React owns the control and layout.
  try { window.EryduLessonReadingSize?.postMessage(String(percent)); } catch {}
}
export function useLessonReadingSize() {
  const [percent, setPercent] = useState(read);
  useEffect(() => {
    const update = event => {
      if (valid(event.detail?.percent)) setPercent(event.detail.percent);
    };
    const hydrate = event => {
      if (valid(event.detail?.percent)) change(event.detail.percent);
    };
    const storage = event => {
      if (event.key === key() || event.key === 'user' || event.key === null) setPercent(read());
    };
    window.addEventListener(EVENT, update);
    window.addEventListener('erydu:reading-size-preference', hydrate);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener(EVENT, update);
      window.removeEventListener('erydu:reading-size-preference', hydrate);
      window.removeEventListener('storage', storage);
    };
  }, []);
  return [percent, change];
}
export function lessonReadingStyle(percent) {
  return percent === 100 ? undefined : { zoom: String(percent / 100) };
}
export default function LessonReadingSize({ isAr }) {
  const [percent, changePercent] = useLessonReadingSize();
  const id = useId();
  const text = value => uiText(value, isAr ? 'ar' : 'en');
  return <div className="erydu-reading-size mt-3 border-t border-line pt-3">
    <label htmlFor={id} className="flex items-center justify-between gap-3 px-1 text-sm font-semibold text-ink">
      {text('Lesson content size')}
      <output htmlFor={id} dir="ltr" className="tabular-nums">{percent}%</output>
    </label>
    <input id={id} type="range" min="70" max="130" step="5" value={percent}
      onChange={event => changePercent(Number(event.target.value))}
      dir="ltr" className="my-1 block h-10 w-full cursor-pointer accent-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600" />
    <button type="button" onClick={() => changePercent(100)}
      className="min-h-10 px-1 text-xs text-slate underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600">
      {text('Default size')}
    </button>
  </div>;
}
