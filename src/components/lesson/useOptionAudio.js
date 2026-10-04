import { useEffect, useRef, useState } from 'react';
import api from '../../api/client';
import { sounds } from '../../lib/sounds';
import { createOptionPlayer, optionRecordings } from '../../lib/optionAudio';

export function useOptionAudio(exercise, metadata, disabled) {
  const player = useRef(null);
  const generation = useRef(0);
  if (!player.current) player.current = createOptionPlayer();
  const [allowed, setAllowed] = useState(true); // on unless the account setting says sound is off
  const [gameMuted, setGameMuted] = useState(() => {
    try { return localStorage.getItem('gb-muted') === '1'; } catch { return false; }
  });
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  const urls = optionRecordings(exercise, metadata);
  const identity = exercise?.id;
  useEffect(() => {
    const onMute = (event) => {
      setGameMuted(!!event.detail);
      if (event.detail) { generation.current++; player.current.stop(); }
    };
    window.addEventListener('gb-mute', onMute);
    return () => window.removeEventListener('gb-mute', onMute);
  }, []);
  useEffect(() => {
    let active = true;
    api.get('/settings').then(({ data }) => {
      if (active) setAllowed(!(data && typeof data === 'object' && data.sound === false));
    }).catch(() => {});
    return () => { active = false; generation.current++; player.current.stop(); };
  }, []);
  useEffect(() => {
    player.current.stop();
    generation.current++;
    setFailed(false);
    return () => player.current.stop();
  }, [identity, disabled, enabled]);
  return {
    stop() { generation.current++; player.current.stop(); },
    ready: !!urls,
    // The switch itself only follows the account setting; mutes silence playback in pronounce().
    allowed,
    enabled,
    failed,
    toggle() { generation.current++; player.current.stop(); setEnabled((value) => !value); },
    pronounce(index) {
      if (!urls || !enabled || !allowed || gameMuted || disabled || sounds.isMuted()) return;
      const attempt = ++generation.current;
      setFailed(false);
      player.current.play(urls[index]).then((ok) => {
        if (!ok && generation.current === attempt) setFailed(true);
      });
    },
  };
}
