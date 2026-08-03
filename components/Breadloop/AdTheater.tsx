import React, { useState, useEffect, useRef } from 'react';

interface Ad {
  id: number;
  sponsor: string;
  desc: string;
  theme: string;
}

interface AdTheaterProps {
  windowId: string | null;
  onLivenessTrigger: () => void;
  // OLD BREADLOOP SUNSET — onTheaterComplete updated to empty params
  onTheaterComplete: () => void;
  livenessPassed: boolean;
  onExitSession: () => void;
}

/**
 * AdTheater
 * Purpose: Simulates immersive ad exposure streams (5 sponsored rewarded ads) with a mid-stream random visual gauntlet challenge trigger.
 * Params:
 *   - windowId (string | null): The active room window ID
 *   - onLivenessTrigger (() => void): Signals the orchestrator to launch liveness confirmation step midway
 *   - onTheaterComplete (() => void): Shuts down simulation
 *   - livenessPassed (boolean): React state proving the latest liveness hurdle was verified
 *   - onExitSession (() => void): Abandons current pending cycle and returns back to schedule
 * Canon Reference: Breadloop V2 — Sponsor ad theater simulation and mid-session liveness hook.
 */
export const AdTheater: React.FC<AdTheaterProps> = ({
  windowId,
  onLivenessTrigger,
  onTheaterComplete,
  livenessPassed,
  onExitSession
}) => {
  const ads: Ad[] = [
    { id: 1, sponsor: "Acolyte Telecom", desc: "QUANTUM FIREWALL BACKBONE INTEGRITY", theme: "from-cyan-900/30 to-slate-900" },
    { id: 2, sponsor: "AdForge Synthetics", desc: "COGNITIVE COG-LOOP SYSTEM DISTRIBUTION", theme: "from-orange-950/40 to-slate-900" },
    { id: 3, sponsor: "Vanguard Core", desc: "MATRIX SHIELD AND IMMUNITY CHANNELS", theme: "from-purple-900/30 to-slate-900" },
    { id: 4, sponsor: "Silicon Frontier", desc: "STANDALONE COMPUTE DOME NODE LEASE", theme: "from-indigo-900/30 to-slate-900" },
    { id: 5, sponsor: "Sol-Clan Grid", desc: "SECURED COOPERATIVE EXHAUST COILS", theme: "from-amber-900/30 to-slate-900" },
  ];

  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [secLeft, setSecLeft] = useState(15);
  const [isPlaying, setIsPlaying] = useState(true);
  // OLD BREADLOOP SUNSET — accumulatedCoins state removed

  const livenessTriggeredRef = useRef(false);

  // Core exposure progression tick
  useEffect(() => {
    if (!isPlaying) return;

    // Check if we reached the midway point (Ad 3) and need to demand humanoid presence proof
    if (currentAdIndex === 2 && !livenessPassed && !livenessTriggeredRef.current) {
      setIsPlaying(false);
      livenessTriggeredRef.current = true;
      onLivenessTrigger();
      return;
    }

    const interval = setInterval(() => {
      setSecLeft((prev) => {
        if (prev <= 1) {
          if (currentAdIndex < ads.length - 1) {
            setCurrentAdIndex((prevIdx) => prevIdx + 1);
            return 15; // Reset ad length (15s)
          } else {
            // Completed all ads! Emit final coin rewards to parent thank you step
            setIsPlaying(false);
            // OLD BREADLOOP SUNSET — client-triggered coin amount removed
            onTheaterComplete();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, currentAdIndex, livenessPassed, onTheaterComplete, onLivenessTrigger]);

  // Handle returning from successful liveness proof
  useEffect(() => {
    if (livenessPassed && currentAdIndex === 2 && !isPlaying) {
      setIsPlaying(true);
    }
  }, [livenessPassed, currentAdIndex, isPlaying]);

  const currentAd = ads[currentAdIndex];

  // Developer fast-bypass so QA runs exceptionally smoothly
  const handleQAFastForward = () => {
    // OLD BREADLOOP SUNSET — onTheaterComplete argument removed
    onTheaterComplete();
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-6 font-mono text-left" id="ad-theater-node">
      {/* VIRTUAL REWARDED SCREEN */}
      <div className={`border border-white/10 bg-gradient-to-b ${currentAd.theme} rounded-[16px] overflow-hidden shadow-2xl relative flex flex-col min-h-[380px] p-6 justify-between`}>
        {/* TOP STATUS BAR */}
        <div className="flex justify-between items-center border-b border-white/5 pb-4">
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
        <div className="my-auto flex flex-col gap-3 text-center py-8">
          <span className="text-[10px] text-white/30 uppercase tracking-[0.4em] font-extrabold">
            PRESENTED BY // {currentAd.sponsor}
          </span>
          <h1 className="text-2xl font-black text-white px-4 leading-normal uppercase tracking-wide">
            {currentAd.desc}
          </h1>
          <p className="text-[11px] text-white/40 max-w-sm mx-auto uppercase tracking-wider mt-2">
            Fostering decentralized bandwidth channels and network incentives globally.
          </p>
        </div>

        {/* BOTTOM HUD / TIMERS */}
        <div className="flex flex-col gap-3 border-t border-white/5 pt-4">
          {/* TRACK LOADING BAR */}
          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#FF5E00] transition-all duration-1000 ease-linear"
              style={{ width: `${((15 - secLeft) / 15) * 100}%` }}
            />
          </div>

          <div className="flex justify-end items-center text-[10px]">
            {/* OLD BREADLOOP SUNSET — WALLET_CREDIT_POTENT display removed */}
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
          {/* Bracket label removed — plain text only per standing rule */}
          ABANDON STREAM
        </button>

        {/* QA SKIP EXPEDITIONS */}
        <button
          onClick={handleQAFastForward}
          className="text-[10px] text-[#FFD600]/60 hover:text-[#FFD600] uppercase font-black tracking-widest transition-all bg-transparent border border-[#FFD600]/20 px-4 py-2 rounded"
          id="btn-theater-qa-skip"
        >
          {/* Bracket label removed — plain text only per standing rule */}
          QA: SKIP MOVIE
        </button>
      </div>
    </div>
  );
};
