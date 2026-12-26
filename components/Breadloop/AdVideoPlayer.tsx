import React, { useState, useEffect, useRef } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../logic/firebase';
import { SEGMENT_SECONDS, SEGMENT_COUNT, THEATER_DURATION, LIVENESS_SEGMENT_INDEX } from './theaterConfig';

interface AdVideoPlayerProps {
  paused: boolean;
  onSegmentChange: (index: number, progress: number) => void;
  onLivenessTrigger: () => void;
  onComplete: () => void;
}

const TICK_MS = 250;

// Verified via archive.org metadata API: NASA TV upload, ~202s, ~19MB, h.264 mp4.
// Fallback only — used when config/platform.ad_source is unset or the read fails.
const NASA_FALLBACK_URL = 'https://archive.org/download/nasa_tv-ScienceCasts_-_Auroras_Underfoot/ScienceCasts_-_Auroras_Underfoot.mp4';

/**
 * AdVideoPlayer
 * Purpose: Plays the configured ad video and runs the theater clock.
 * Ad source pulled from config/platform — swap to AppLovin MAX SDK config when
 * account activates. No code change needed, just update Firestore doc.
 * The 5 x 60s theater (liveness at segment 3, see theaterConfig) runs on its own
 * clock, paused only while `paused` is true. It used to advance on the video's
 * timeupdate, so a slow, blocked (autoplay) or dead video froze the whole show.
 */
export const AdVideoPlayer: React.FC<AdVideoPlayerProps> = ({
  paused,
  onSegmentChange,
  onLivenessTrigger,
  onComplete
}) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [needsTap, setNeedsTap] = useState(false);
  // Sound is attempted first; Android may only allow muted autoplay without a tap
  const [muted, setMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const elapsedRef = useRef(0);
  const livenessTriggeredRef = useRef(false);
  const completedRef = useRef(false);
  // Latest callbacks/paused, read by the interval without restarting it
  const live = useRef({ paused, onSegmentChange, onLivenessTrigger, onComplete });
  live.current = { paused, onSegmentChange, onLivenessTrigger, onComplete };

  useEffect(() => {
    let active = true;
    const loadSource = async () => {
      try {
        const snap = await getDoc(doc(db, 'config', 'platform'));
        const adSource = snap.exists() ? snap.data().ad_source : null;
        if (active) {
          setSourceUrl(adSource?.type === 'VIDEO_URL' && adSource.url ? adSource.url : NASA_FALLBACK_URL);
        }
      } catch {
        if (active) setSourceUrl(NASA_FALLBACK_URL); // Fallback to NASA test clip on config read failure
      }
    };
    loadSource();
    return () => { active = false; };
  }, []);

  // Theater clock: advances only while not paused, independent of the video
  useEffect(() => {
    let last = Date.now();
    const tick = setInterval(() => {
      const now = Date.now();
      const dt = (now - last) / 1000;
      last = now;
      const cb = live.current;
      if (cb.paused || completedRef.current) return;

      elapsedRef.current = Math.min(THEATER_DURATION, elapsedRef.current + dt);
      const t = elapsedRef.current;
      const segmentIndex = Math.min(Math.floor(t / SEGMENT_SECONDS), SEGMENT_COUNT - 1);
      cb.onSegmentChange(segmentIndex, (t % SEGMENT_SECONDS) / SEGMENT_SECONDS);

      // Midway liveness check — segment 3 of 5
      if (segmentIndex === LIVENESS_SEGMENT_INDEX && !livenessTriggeredRef.current) {
        livenessTriggeredRef.current = true;
        cb.onLivenessTrigger();
      }
      if (t >= THEATER_DURATION) {
        completedRef.current = true;
        cb.onComplete();
      }
    }, TICK_MS);
    return () => clearInterval(tick);
  }, []);

  // Video follows the clock's paused state. Try with sound; if Android refuses
  // unmuted autoplay, fall back to muted (offering TAP FOR SOUND); if even muted
  // playback is refused, offer TAP TO PLAY.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused) {
      video.pause();
      return;
    }
    video.muted = muted;
    video.play().then(() => setNeedsTap(false)).catch(() => {
      if (!video.muted) {
        video.muted = true;
        setMuted(true);
        video.play().then(() => setNeedsTap(false)).catch(() => setNeedsTap(true));
      } else {
        setNeedsTap(true);
      }
    });
  }, [paused, sourceUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  // A dead configured URL (e.g. a 403) swaps to the known-good fallback once
  const handleError = () => {
    if (sourceUrl !== NASA_FALLBACK_URL) setSourceUrl(NASA_FALLBACK_URL);
  };

  // A tap is a user gesture, so playback with sound is allowed from here
  const handleTapToPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setMuted(false);
    video.play().then(() => setNeedsTap(false)).catch(() => {});
  };

  const handleUnmute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    setMuted(false);
  };

  return (
    <>
      {sourceUrl && (
        <video
          ref={videoRef}
          src={sourceUrl}
          autoPlay
          muted={muted}
          loop
          playsInline
          preload="auto"
          onError={handleError}
          className="absolute inset-0 w-full h-full object-cover rounded-[16px] bg-black [transform:translateZ(0)] [backface-visibility:hidden]"
        />
      )}
      {needsTap && (
        <button
          type="button"
          onClick={handleTapToPlay}
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 rounded-[16px] text-white font-black text-xs uppercase tracking-widest"
        >
          TAP TO PLAY VIDEO
        </button>
      )}
      {!needsTap && muted && (
        <button
          type="button"
          onClick={handleUnmute}
          className="absolute bottom-24 right-4 z-30 px-3 py-2 rounded-[8px] bg-black/70 border border-white/30 text-white font-black text-[11px] uppercase tracking-widest"
          id="btn-theater-unmute"
        >
          🔇 TAP FOR SOUND
        </button>
      )}
    </>
  );
};
