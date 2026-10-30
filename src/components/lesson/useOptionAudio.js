import { useEffect, useRef, useState } from 'react';
import { createOptionPlayer, optionRecordings } from '../../lib/optionAudio';

export function useOptionAudio(exercise, metadata, disabled) {
  const player = useRef(null);
  const generation = useRef(0);
  if (!player.current) player.current = createOptionPlayer();
  const [failed, setFailed] = useState(false);
  const urls = optionRecordings(exercise, metadata);
  const identity = exercise?.id;
  useEffect(() => {
    player.current.stop();
    generation.current++;
    setFailed(false);
    return () => player.current.stop();
  }, [identity, disabled]);
  return {
    stop() { generation.current++; player.current.stop(); },
    ready: !!urls,
    allowed: true,
    enabled: true,
    failed,
    pronounce(index) {
      if (!urls || disabled) return;
      const attempt = ++generation.current;
      setFailed(false);
      player.current.play(urls[index]).then((ok) => {
        if (!ok && generation.current === attempt) setFailed(true);
      });
    },
  };
}
