import { uiText } from "../../lib/uiText.js";
import { useRef, useState } from 'react';
import { RotateCcw, Turtle } from 'lucide-react';
import ClipPlayer from '../clips/ClipPlayer';
import { RTL_LANGS } from '../../lib/clips';

/**
 * "Video clip" exercise body: plays a real-speech clip (snapshot stored in
 * metadata.clip). The line's text stays hidden until the learner answers,
 * so "What did they say?" is a real listening test.
 */
export function ClipExercise({ clip, revealed }) {
  const player = useRef(null);
  const [slow, setSlow] = useState(false);
  if (!clip?.video) return null;
  const rtl = RTL_LANGS.has(clip.lang);
  return (
    <div className="mx-auto mb-6 w-full max-w-[640px]">
      <ClipPlayer ref={player} video={clip.video} startMs={clip.start_ms} endMs={clip.end_ms} rate={slow ? 0.75 : 1} />
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" onClick={() => player.current?.replay()} className="flex items-center gap-1.5 rounded-xl border-2 border-line bg-surface px-3 py-2 text-sm font-extrabold text-ink hover:bg-paper">
          <RotateCcw size={16} />{uiText(" Replay")}</button>
        <button type="button" onClick={() => setSlow((s) => !s)} aria-pressed={slow} className={`flex items-center gap-1.5 rounded-xl border-2 px-3 py-2 text-sm font-extrabold ${slow ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-line bg-surface text-ink hover:bg-paper'}`}>
          <Turtle size={16} /> 0.75×
        </button>
      </div>
      {revealed && (
        <div className="mt-3 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-center">
          <p dir={rtl ? 'rtl' : 'auto'} className="text-lg font-extrabold text-ink">{clip.text}</p>
          {clip.romanization && <p className="text-sm font-bold text-slate">{clip.romanization}</p>}
          {clip.translation && <p className="text-sm font-bold text-emerald-700">{clip.translation}</p>}
        </div>
      )}
    </div>
  );
}
