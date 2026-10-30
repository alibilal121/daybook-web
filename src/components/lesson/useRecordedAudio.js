import { useEffect, useRef, useState } from 'react';
import { createOptionPlayer } from '../../lib/optionAudio';

/** Playback for an existing stored recording, never synthesized text. */
export function useRecordedAudio(identity, { preserveVoice = false } = {}) {
  const player = useRef(null);
  if (!player.current) player.current = createOptionPlayer(undefined, { preserveVoice });
  const sequence = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const stop = () => { sequence.current++; player.current.stop(); setPlaying(false); };
  useEffect(() => {
    sequence.current++; player.current.stop(); setPlaying(false); setFailed(false);
    return () => { sequence.current++; player.current.stop(); };
  }, [identity]);
  return { allowed: true, playing, failed, stop,
    async play(url, rate = 1, onEnded) {
      const request = ++sequence.current;
      setPlaying(true); setFailed(false);
      const ok = await player.current.play(url, rate, () => {
        if (sequence.current !== request) return;
        setPlaying(false); onEnded?.();
      });
      if (sequence.current === request && !ok) { setPlaying(false); setFailed(true); }
      return ok;
    },
  };
}
