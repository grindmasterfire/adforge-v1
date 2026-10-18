import React, { useState, useEffect, useRef } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../logic/firebase';

interface AdVideoPlayerProps {
  paused: boolean;
  onSegmentChange: (index: number, progress: number) => void;
  onLivenessTrigger: () => void;
  onComplete: () => void;
}

const SEGMENT_SECONDS = 15;
const SEGMENT_COUNT = 5;
const THEATER_DURATION = SEGMENT_SECONDS * SEGMENT_COUNT; // 75s virtual theater length

// Verified via archive.org metadata API: NASA TV upload, ~202s, ~19MB, h.264 mp4.
// Fallback only — used when config/platform.ad_source is unset or the read fails.
const NASA_FALLBACK_URL = 'https://archive.org/download/nasa_tv-ScienceCasts_-_Auroras_Underfoot/ScienceCasts_-_Auroras_Underfoot.mp4';

/**
 * AdVideoPlayer
 * Purpose: Owns the real <video> element and its source URL.
 * Ad source pulled from config/platform — swap to AppLovin MAX SDK config when
 * account activates. No code change needed, just update Firestore doc.
 * Slices the video's real playback time into 5 virtual 15s segments so the
 * existing sponsor-cycling/liveness-trigger pacing survives a single real
 * video source instead of AdTheater's old 5 independently-timed fake ad slots.
 */
export const AdVideoPlayer: React.FC<AdVideoPlayerProps> = ({
  paused,
  onSegmentChange,
  onLivenessTrigger,
  onComplete
}) => {
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const livenessTriggeredRef = useRef(false);
  const completedRef = useRef(false);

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

  // Liveness gauntlet pauses/resumes real playback via the controlled `paused` prop.
  useEffect(() => {
    if (!videoRef.current) return;
    if (paused) videoRef.current.pause();
    else videoRef.current.play().catch(() => {});
  }, [paused]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || completedRef.current) return;

    const t = Math.min(video.currentTime, THEATER_DURATION);
    const segmentIndex = Math.min(Math.floor(t / SEGMENT_SECONDS), SEGMENT_COUNT - 1);
    const progress = (t % SEGMENT_SECONDS) / SEGMENT_SECONDS;
    onSegmentChange(segmentIndex, progress);

    // Midway liveness check — same relative pacing as the old fake-timer version (ad 3 of 5).
    if (segmentIndex === 2 && !livenessTriggeredRef.current) {
      livenessTriggeredRef.current = true;
      onLivenessTrigger();
    }

    if (video.currentTime >= THEATER_DURATION) {
      completedRef.current = true;
      onComplete();
    }
  };

  // A dead configured URL (e.g. a 403) never fires timeupdate, freezing the
  // theater at segment 1. Swap to the known-good fallback once; if that also
  // fails there is nothing playable and the user can abandon the stream.
  const handleError = () => {
    if (sourceUrl !== NASA_FALLBACK_URL) setSourceUrl(NASA_FALLBACK_URL);
  };

  const handleEnded = () => {
    // Real video may be shorter than the 75s virtual theater window.
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  };

  if (!sourceUrl) {
    return (
      <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-black rounded-[16px]">
        <span className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      src={sourceUrl}
      autoPlay
      muted
      playsInline
      onTimeUpdate={handleTimeUpdate}
      onEnded={handleEnded}
      onError={handleError}
      className="absolute inset-0 w-full h-full object-cover rounded-[16px] bg-black"
    />
  );
};
