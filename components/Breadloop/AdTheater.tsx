/**
 * UNIT 18.0: BREADLOOP ATTENTION THEATER (MOBILE-ONLY INTEGRATION)
 * Protocol: Responsive full-bleed stage layouts.
 * Updated: Real <video> playback moved to AdVideoPlayer.tsx — this file is now
 * the orchestrator (sponsor overlay cycling, liveness handoff, exit control).
 */
import React, { useState, useEffect, useRef } from 'react';
import { AdVideoPlayer } from './AdVideoPlayer';
import { SEGMENT_SECONDS } from './theaterConfig';
import { useIsLandscape } from '../shared/useIsLandscape';

interface Ad {
  id: number;
  sponsor: string;
  desc: string;
  theme: string;
}

interface AdTheaterProps {
  windowId: string | null;
  onLivenessTrigger: () => void;
  onTheaterComplete: () => void;
  livenessPassed: boolean;
  onExitSession: () => void;
}

/**
 * AdTheater
 * Purpose: Orchestrates the sponsor-branded ad theater around a real video
 * exposure stream, with a mid-stream liveness gauntlet trigger.
 * Params:
 *   - onLivenessTrigger (() => void): Signals the orchestrator to launch liveness confirmation step midway
 *   - onTheaterComplete (() => void): Shuts down simulation
 *   - livenessPassed (boolean): React state proving the latest liveness hurdle was verified
 *   - onExitSession (() => void): Abandons current pending cycle and returns back to schedule
 * Canon Reference: Breadloop V2 — Sponsor ad theater and mid-session liveness hook.
 */
export const AdTheater: React.FC<AdTheaterProps> = ({
  windowId,
  onLivenessTrigger,
  onTheaterComplete,
  livenessPassed,
  onExitSession
}) => {
  const ads: Ad[] = [
    // Placeholder slots until real sponsors are booked — labelled as test
    // footage so nothing implies a paying sponsor that doesn't exist.
    { id: 1, sponsor: "AdForge Test Reel", desc: "SPONSOR SLOT 1 — TEST FOOTAGE", theme: "from-cyan-900/30 to-slate-900" },
    { id: 2, sponsor: "AdForge Test Reel", desc: "SPONSOR SLOT 2 — TEST FOOTAGE", theme: "from-orange-950/40 to-slate-900" },
    { id: 3, sponsor: "AdForge Test Reel", desc: "SPONSOR SLOT 3 — TEST FOOTAGE", theme: "from-purple-900/30 to-slate-900" },
    { id: 4, sponsor: "AdForge Test Reel", desc: "SPONSOR SLOT 4 — TEST FOOTAGE", theme: "from-indigo-900/30 to-slate-900" },
    { id: 5, sponsor: "AdForge Test Reel", desc: "SPONSOR SLOT 5 — TEST FOOTAGE", theme: "from-amber-900/30 to-slate-900" },
  ];

  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [awaitingLiveness, setAwaitingLiveness] = useState(false);

  const handleSegmentChange = (index: number, segmentProgress: number) => {
    setCurrentAdIndex(index);
    setProgress(segmentProgress);
  };

  const handleLivenessTrigger = () => {
    setAwaitingLiveness(true);
    onLivenessTrigger();
  };

  const isLandscape = useIsLandscape();
  const theaterRef = useRef<HTMLDivElement>(null);
  // Flags the theater as on-screen so the app-wide portrait guard lets it rotate
  useEffect(() => {
    document.body.dataset.theater = 'on';
    return () => { delete document.body.dataset.theater; };
  }, []);

  // Repaint nudge on orientation flip: Chrome on Android can leave the page
  // surface blank white after rotation with video playing; toggling a
  // compositor layer on the container forces a fresh paint of the new frame
  useEffect(() => {
    const el = theaterRef.current;
    if (!el) return;
    el.style.transform = 'translateZ(0)';
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => { el.style.transform = ''; });
    });
    return () => cancelAnimationFrame(raf);
  }, [isLandscape]);

  const currentAd = ads[currentAdIndex];
  const secLeftTotal = Math.max(1, Math.ceil(SEGMENT_SECONDS * (1 - progress)));
  const secLeft = `${Math.floor(secLeftTotal / 60)}:${String(secLeftTotal % 60).padStart(2, '0')}`;

  return (
    <div ref={theaterRef} className={isLandscape
      ? 'fixed inset-0 z-[7000] bg-black flex flex-col font-mono text-left'
      : 'w-full max-w-xl mx-auto flex flex-col gap-6 font-mono text-left'} id="ad-theater-node">
      {/* VIRTUAL REWARDED SCREEN — fills the whole screen when the phone is sideways */}
      <div className={isLandscape
        ? 'relative flex-1 flex flex-col justify-between p-6 overflow-hidden'
        : `border border-white/10 bg-gradient-to-b ${currentAd.theme} rounded-[16px] overflow-hidden shadow-2xl relative flex flex-col min-h-[380px] p-6 justify-between`}>
        <AdVideoPlayer
          paused={awaitingLiveness && !livenessPassed}
          onSegmentChange={handleSegmentChange}
          onLivenessTrigger={handleLivenessTrigger}
          onComplete={onTheaterComplete}
        />

        {/* TOP STATUS BAR */}
        <div className="relative z-10 flex justify-between items-center border-b border-white/5 pb-4 bg-black/40 -m-6 mb-0 p-6 rounded-t-[16px]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
            <span className="text-[9px] text-[#FF5E00] font-black tracking-widest uppercase">
              REWARDED EXPOSURE ACTIVE
            </span>
          </div>
          <span className="text-[10px] text-white/75 uppercase font-bold">
            AD {currentAd.id} OF {ads.length}
          </span>
        </div>

        {/* SPONSOR TAG — small, so the video itself is what the viewer sees */}
        <div className="relative z-10 self-start mt-3 px-3 py-1.5 rounded-[8px] bg-black/60 border border-white/10">
          <span className="text-[10px] text-white/80 uppercase tracking-[0.2em] font-black">
            {currentAd.sponsor} · {currentAd.desc}
          </span>
        </div>
        <div className="flex-1" />

        {/* BOTTOM HUD / TIMERS */}
        <div className="relative z-10 flex flex-col gap-3 border-t border-white/5 pt-4 bg-black/40 -m-6 mt-0 p-6 rounded-b-[16px]">
          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#FF5E00] transition-all duration-1000 ease-linear"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div className="flex justify-end items-center text-[10px]">
            <div className="bg-black/60 border border-white/10 px-3 py-1.5 rounded-[6px]">
              <span className="text-white/80 font-bold text-xs">{secLeft} REMAINING</span>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK DESTRUCT BUTTONS */}
      <div className={isLandscape ? 'absolute top-24 left-6 z-20' : 'flex justify-between items-center px-2'}>
        <button
          onClick={onExitSession}
          className="text-[10px] text-white/65 hover:text-white uppercase font-black tracking-widest transition-all bg-transparent border border-white/10 px-4 py-2 rounded"
          id="btn-theater-exit"
        >
          ABANDON STREAM
        </button>

      </div>
    </div>
  );
};
