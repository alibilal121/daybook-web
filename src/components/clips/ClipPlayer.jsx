import { uiText } from "../../lib/uiText.js";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { mediaUrl } from '../../lib/clips';

// YouTube IFrame API, loaded once per page.
let ytReady;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytReady) {
    ytReady = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      document.head.appendChild(s);
    });
  }
  return ytReady;
}

/**
 * Plays one [startMs, endMs) moment of a YouTube video (privacy-enhanced
 * embed) or an uploaded file. Starts playing when `autoPlay` is set and the
 * range changes. Ref API: replay(), setRate(r), pause().
 * `onTime(ms)` fires while playing; `onEnded()` when the range finishes.
 */
const ClipPlayer = forwardRef(function ClipPlayer(
  { video, startMs, endMs, autoPlay = true, rate = 1, onTime, onEnded, className = '' },
  ref
) {
  const hostRef = useRef(null);
  const yt = useRef(null);
  const file = useRef(null);
  const ready = useRef(false);
  const range = useRef({ startMs, endMs, armed: false });
  const cb = useRef({ onTime, onEnded });
  cb.current = { onTime, onEnded };
  const [error, setError] = useState(null);
  const isYouTube = video?.source === 'youtube';

  const api = {
    now() {
      if (isYouTube) { const t = yt.current?.getCurrentTime?.(); return typeof t === 'number' ? t * 1000 : null; }
      return file.current ? file.current.currentTime * 1000 : null;
    },
    playing() {
      if (isYouTube) return yt.current?.getPlayerState?.() === 1;
      return file.current ? !file.current.paused : false;
    },
    playRange() {
      const { startMs: s } = range.current;
      range.current.armed = true;
      if (isYouTube) {
        if (!ready.current) return;
        yt.current.seekTo(s / 1000, true);
        yt.current.playVideo();
      } else if (file.current) {
        file.current.currentTime = s / 1000;
        file.current.play().catch(() => {});
      }
    },
    pause() {
      if (isYouTube) yt.current?.pauseVideo?.(); else file.current?.pause?.();
    },
    setRate(r) {
      if (isYouTube) yt.current?.setPlaybackRate?.(r);
      else if (file.current) file.current.playbackRate = r;
    },
  };

  useImperativeHandle(ref, () => ({ replay: api.playRange, pause: api.pause, setRate: api.setRate }));

  // Create the YouTube player once per video.
  useEffect(() => {
    if (!isYouTube || !video?.youtube_id) return undefined;
    let cancelled = false;
    ready.current = false;
    setError(null);
    loadYouTubeApi().then((YT) => {
      if (cancelled || !hostRef.current) return;
      hostRef.current.innerHTML = '<div></div>';
      yt.current = new YT.Player(hostRef.current.firstChild, {
        host: 'https://www.youtube-nocookie.com',
        videoId: video.youtube_id,
        width: '100%',
        height: '100%',
        playerVars: {
          rel: 0, modestbranding: 1, playsinline: 1, cc_load_policy: 0, iv_load_policy: 3,
          start: Math.floor((range.current.startMs || 0) / 1000),
        },
        events: {
          onReady: () => {
            ready.current = true;
            yt.current.setPlaybackRate(rate);
            if (autoPlay) api.playRange();
          },
          onError: (e) => setError(e.data === 101 || e.data === 150 ? 'embed' : 'play'),
        },
      });
    });
    return () => {
      cancelled = true;
      ready.current = false;
      try { yt.current?.destroy(); } catch { /* gone */ }
      yt.current = null;
    };
  }, [isYouTube, video?.youtube_id]); // eslint-disable-line react-hooks/exhaustive-deps

  // New range on the same video → jump there.
  useEffect(() => {
    range.current = { startMs, endMs, armed: false };
    if (autoPlay && (ready.current || !isYouTube)) api.playRange();
  }, [startMs, endMs, video?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { api.setRate(rate); }, [rate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stop at the end of the range; report the playhead.
  useEffect(() => {
    const id = setInterval(() => {
      const ms = api.now();
      if (ms == null || !api.playing()) return;
      cb.current.onTime?.(ms);
      if (range.current.armed && ms >= range.current.endMs) {
        range.current.armed = false;
        api.pause();
        cb.current.onEnded?.();
      }
    }, 80);
    return () => clearInterval(id);
  }, [isYouTube]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!video) return null;
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-2xl bg-black ${className}`}>
      {isYouTube ? (
        <div ref={hostRef} className="absolute inset-0 [&>*]:h-full [&>*]:w-full" />
      ) : (
        <video
          ref={file}
          src={mediaUrl(video.media_url)}
          playsInline
          preload="auto"
          controls={false}
          onClick={() => api.playRange()}
          onLoadedMetadata={() => { api.setRate(rate); if (autoPlay) api.playRange(); }}
          onError={() => setError('play')}
          className="absolute inset-0 h-full w-full"
        />
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-4 text-center text-sm font-bold text-white">
          {error === 'embed' ? uiText("This video can’t be played here. Try the next clip.") : uiText("This clip could not be played.")}
        </div>
      )}
    </div>
  );
});

export default ClipPlayer;
