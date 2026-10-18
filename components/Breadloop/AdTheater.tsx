/**
 * UNIT 18.0: BREADLOOP ATTENTION THEATER (MOBILE-ONLY INTEGRATION)
 * Protocol: Responsive full-bleed stage layouts.
 * Updated: Real <video> playback moved to AdVideoPlayer.tsx — this file is now
 * the orchestrator (sponsor overlay cycling, liveness handoff, exit/QA controls).
 */
import React, { useState } from 'react';
import { AdVideoPlayer } from './AdVideoPlayer';

interface Ad {
  id: number;
  sponsor: string;
  desc: string;
  theme: string;
}

const SEGMENT_SECONDS = 15; // must match AdVideoPlayer's own segment length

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

  const currentAd = ads[currentAdIndex];
  const secLeft = Math.max(1, Math.ceil(SEGMENT_SECONDS * (1 - progress)));

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-6 font-mono text-left" id="ad-theater-node">
      {/* VIRTUAL REWARDED SCREEN */}
      <div className={`border border-white/10 bg-gradient-to-b ${currentAd.theme} rounded-[16px] overflow-hidden shadow-2xl relative flex flex-col min-h-[380px] p-6 justify-between`}>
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
          <span className="text-[10px] text-white/40 uppercase font-bold">
            AD {currentAd.id} OF {ads.length}
          </span>
        </div>

        {/* SPONSOR CONTENT (BODY) */}
        <div className="relative z-10 my-auto flex flex-col gap-3 text-center py-8 bg-black/50 rounded-[12px] p-4">
          <span className="text-[10px] text-white/30 uppercase tracking-[0.4em] font-extrabold">
            PRESENTED BY // {currentAd.sponsor}
          </span>
          <h1 className="text-2xl font-black text-white px-4 leading-normal uppercase tracking-wide">
            {currentAd.desc}
          </h1>
        </div>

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
              <span className="text-white/80 font-bold text-xs">{secLeft}s REMAINING</span>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK DESTRUCT BUTTONS */}
      <div className="flex justify-between items-center px-2">
        <button
          onClick={onExitSession}
          className="text-[10px] text-white/30 hover:text-white uppercase font-black tracking-widest transition-all bg-transparent border border-white/10 px-4 py-2 rounded"
          id="btn-theater-exit"
        >
          ABANDON STREAM
        </button>

        {/* QA SKIP EXPEDITIONS */}
        <button
          onClick={onTheaterComplete}
          className="text-[10px] text-[#FFD600]/60 hover:text-[#FFD600] uppercase font-black tracking-widest transition-all bg-transparent border border-[#FFD600]/20 px-4 py-2 rounded"
          id="btn-theater-qa-skip"
        >
          QA: SKIP MOVIE
        </button>
      </div>
    </div>
  );
};
