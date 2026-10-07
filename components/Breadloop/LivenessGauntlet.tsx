import React, { useState, useEffect } from 'react';
import { callFunction } from '../../logic/firebase';

interface LivenessGauntletProps {
  windowId: string | null;
  onSuccess: () => void;
  onFailure: () => void;
}

/**
 * LivenessGauntlet
 * Purpose: Presents an interactive 3x3 node-response puzzle to prevent bot automation, requiring clicking a high-intensity blinking target within a 15s timer.
 * Params:
 *   - windowId (string | null): Active window UUID
 *   - onSuccess (() => void): Resumes ad exposure mode and records verified pass state
 *   - onFailure (() => void): Voids the session as inactive or automated
 * Canon Reference: Breadloop V2 — Random AFK liveness detection gate.
 */
export const LivenessGauntlet: React.FC<LivenessGauntletProps> = ({
  windowId,
  onSuccess,
  onFailure
}) => {
  const [timeLeft, setTimeLeft] = useState(15);
  const [activeNode, setActiveNode] = useState<number>(0);
  const [verifiedHits, setVerifiedHits] = useState(0);
  const [isRecording, setIsRecording] = useState(false);

  const TARGET_HITS_NEEDED = 3; // Must hit the active lighting node 3 times to prove human cognitive reflexes

  // Coordinated random node placement
  useEffect(() => {
    setActiveNode(Math.floor(Math.random() * 9));
  }, [verifiedHits]);

  // Enforce the 15-second response limit
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onFailure();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [onFailure]);

  const handleNodeClick = async (nodeIndex: number) => {
    if (isRecording) return;
    if (nodeIndex === activeNode) {
      const nextHits = verifiedHits + 1;
      if (nextHits >= TARGET_HITS_NEEDED) {
        setIsRecording(true);
        try {
          await callFunction('recordLivenessPassed', { windowId });
        } catch {
          // recordLivenessPassed failure is non-critical — server re-validates on session close
        } finally {
          setIsRecording(false);
          onSuccess();
        }
      } else {
        setVerifiedHits(nextHits);
      }
    } else {
      // Penalty for incorrect node hit - deduct time
      setTimeLeft((prev) => Math.max(1, prev - 2));
    }
  };

  if (isRecording) {
    return (
      <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center p-12 bg-black/60 border border-white/5 rounded-[16px] font-mono gap-4 min-h-[300px]">
        <span className="w-8 h-8 border-4 border-[#FFD600]/20 border-t-[#FFD600] rounded-full animate-spin" />
        <p className="text-xs text-[#FFD600] uppercase font-black tracking-widest animate-pulse mt-2">
          SECURE_Liveness_SEAL...
        </p>
        <span className="text-[9px] text-white/30 uppercase tracking-widest font-extrabold">
          COMMITTING COGNITIVE SIGNATURE
        </span>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-6 font-mono text-center animate-in zoom-in duration-300" id="liveness-gauntlet-node">
      {/* SECURITY BOX WARNING */}
      <div className="border border-red-500 bg-red-950/20 rounded-[12px] p-6 flex flex-col gap-2 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-500 text-black font-black text-[9px] px-3 py-1 rounded tracking-[0.2em] uppercase">
          HUMANOID LIVENESS REQUIRED
        </div>
        
        <span className="text-3xl font-black text-red-500 tracking-wider mt-2">
          {timeLeft}s
        </span>
        <p className="text-[10px] text-white/50 uppercase tracking-widest">
          COGNITIVE IMPULSE TIMEOUT
        </p>

        <p className="text-[11px] text-white/70 leading-relaxed uppercase mt-3">
          {/* Copy pass: internal "NODE" identifier replaced with user-facing "orange dot" */}
          Sponsor stream paused. Proactively intercepting automated scripts. Tap the blinking <span className="text-[#FF5E00] font-black">orange dot</span> to verify your presence.
          ({verifiedHits} of {TARGET_HITS_NEEDED} validated)
        </p>
      </div>

      {/* 3x3 INTERACTIVE GRID */}
      <div className="grid grid-cols-3 gap-4 bg-black/60 border border-white/5 rounded-[16px] p-6">
        {Array.from({ length: 9 }).map((_, index) => {
          const isActive = index === activeNode;
          return (
            <button
              key={index}
              onClick={() => handleNodeClick(index)}
              className={`h-20 rounded-[12px] border transition-all duration-150 flex items-center justify-center relative select-none ${
                isActive
                  ? 'border-[#FF5E00] bg-[#FF5E00]/20 shadow-[0_0_20px_rgba(255,94,0,0.4)] animate-pulse scale-[1.03]'
                  : 'border-white/5 bg-black/40 hover:bg-white/[0.02] hover:border-white/10 active:bg-white/[0.05]'
              }`}
              id={`liveness-grid-node-${index}`}
            >
              {isActive && (
                <div className="flex flex-col gap-1 items-center justify-center">
                  <span className="text-[10px] font-black text-[#FF5E00] tracking-widest animate-bounce">
                    CLICK!
                  </span>
                  <span className="w-1.5 h-1.5 bg-[#FF5E00] rounded-full" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <span className="text-[8px] text-white/20 uppercase tracking-widest font-bold">
        [ DEFLECTS INTRUSIVE TRAFFIC // BREADLOOP POT INTEGRITY ]
      </span>
    </div>
  );
};
