import React, { useState, useEffect, useRef } from 'react';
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

  // Latest callbacks in refs: the parent re-renders every second (curtain clock),
  // and depending on the callbacks directly rebuilt this timer each second
  const failRef = useRef(onFailure);
  failRef.current = onFailure;
  const doneRef = useRef(false);

  // Enforce the 15-second response limit (paused once the pass is being saved)
  useEffect(() => {
    const timer = setInterval(() => {
      if (doneRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          doneRef.current = true;
          failRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleNodeClick = async (nodeIndex: number) => {
    if (isRecording) return;
    if (nodeIndex === activeNode) {
      const nextHits = verifiedHits + 1;
      if (nextHits >= TARGET_HITS_NEEDED) {
        setIsRecording(true);
        doneRef.current = true;
        // The seat only enters the draw if the server records the pass; one retry
        // covers a network blip, and a real rejection is reported as a failure
        let saved = false;
        for (let attempt = 0; attempt < 2 && !saved; attempt++) {
          try {
            await callFunction('recordLivenessPassed', { windowId });
            saved = true;
          } catch {
            // retried once below, then treated as a failed check
          }
        }
        setIsRecording(false);
        if (saved) onSuccess(); else failRef.current();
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
        <p className="text-sm text-[#FFD600] uppercase font-black tracking-widest animate-pulse mt-2">
          CHECK PASSED
        </p>
        <span className="text-xs text-white/80 font-bold">
          Saving your seat in the draw...
        </span>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-6 font-mono text-center animate-in zoom-in duration-300" id="liveness-gauntlet-node">
      {/* SECURITY BOX WARNING */}
      {/* Solid panel: the room backdrop art made translucent copy unreadable */}
      <div className="border border-red-500 bg-[#16161E] rounded-[12px] p-6 flex flex-col gap-2 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-500 text-black font-black text-[11px] px-3 py-1 rounded tracking-[0.2em] uppercase">
          ARE YOU STILL THERE?
        </div>
        
        <span className="text-3xl font-black text-red-500 tracking-wider mt-2">
          {timeLeft}s
        </span>
        <p className="text-xs text-white/80 uppercase tracking-widest font-bold">
          TIME LEFT
        </p>

        <p className="text-sm text-white leading-relaxed mt-3">
          The video is paused. Tap the blinking <span className="text-[#FF5E00] font-black">orange box</span> {TARGET_HITS_NEEDED} times to show you're watching and stay in the draw.
        </p>
        <p className="text-sm text-[#FFD600] font-black mt-1">
          {verifiedHits} of {TARGET_HITS_NEEDED} done
        </p>
      </div>

      {/* 3x3 INTERACTIVE GRID */}
      <div className="grid grid-cols-3 gap-4 bg-[#16161E] border border-white/10 rounded-[16px] p-6">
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
                  <span className="text-sm font-black text-[#FF5E00] tracking-widest animate-bounce">
                    TAP!
                  </span>
                  <span className="w-1.5 h-1.5 bg-[#FF5E00] rounded-full" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <span className="text-[11px] text-white/60 font-bold">
        This quick check keeps bots out of the Breadloop pot.
      </span>
    </div>
  );
};
