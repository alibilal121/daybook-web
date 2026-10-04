import { useEffect, useRef, useState } from 'react';
import api from '../../api/client';
import { sounds } from '../../lib/sounds';
import { createOptionPlayer } from '../../lib/optionAudio';

/** Playback for an existing stored recording, never synthesized text. */
export function useRecordedAudio(identity) {
  const player = useRef(null);
  if (!player.current) player.current = createOptionPlayer();
  const sequence = useRef(0);
  const [allowed, setAllowed] = useState(true); // on unless the account setting says sound is off
  const [gameMuted, setGameMuted] = useState(() => {
    try { return localStorage.getItem('gb-muted') === '1'; } catch { return false; }
  });
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const stop = () => { sequence.current++; player.current.stop(); setPlaying(false); };
  useEffect(() => {
    const onMute = (event) => { setGameMuted(!!event.detail); if (event.detail) stop(); };
    window.addEventListener('gb-mute', onMute);
    return () => window.removeEventListener('gb-mute', onMute);
  }, []);
  useEffect(() => {
    let mounted = true;
    api.get('/settings').then(({ data }) => {
      if (mounted) setAllowed(!(data && typeof data === 'object' && data.sound === false));
    }).catch(() => {});
    return () => { mounted = false; sequence.current++; player.current.stop(); };
  }, []);
  useEffect(() => {
    sequence.current++; player.current.stop(); setPlaying(false); setFailed(false);
    return () => { sequence.current++; player.current.stop(); };
  }, [identity]);
  return { allowed: allowed && !gameMuted && !sounds.isMuted(), playing, failed, stop,
    async play(url, rate = 1, onEnded) {
      if (!allowed || gameMuted || sounds.isMuted()) return false;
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
