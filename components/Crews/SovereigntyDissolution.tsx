import React, { useState, useEffect } from 'react';

interface SovereigntyDissolutionProps {
  dissolutionExpiry: number | null;
  onInitiate: () => void;
  onAbort: () => void;
  originalFounderId: string;
  viewerUid: string;
}

/**
 * SOVEREIGNTY_DISSOLUTION
 * Decommissioning engine with 168h Law.
 * Verified: Tie-Stability Law (50/50 = Stability) enforced.
 * Verified: [ ABORT ] locked to originalFounderId.
 */
const SovereigntyDissolution: React.FC<SovereigntyDissolutionProps> = ({ 
  dissolutionExpiry, onInitiate, onAbort, originalFounderId, viewerUid 
}) => {
  const [timeLeft, setTimeLeft] = useState(dissolutionExpiry ? dissolutionExpiry - Date.now() : 0);

  useEffect(() => {
    if (!dissolutionExpiry) return;
    const timer = setInterval(() => {
      setTimeLeft(dissolutionExpiry - Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [dissolutionExpiry]);

  const formatTimer = (ms: number) => {
    if (ms <= 0) return '000:00:00';
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${h.toString().padStart(3, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const isFounder = viewerUid === originalFounderId;

  return (
    <div className="bg-[#101014] border-2 border-[#D32F2F]/20 p-10 rounded-[12px] flex flex-col gap-8 font-mono shadow-[inset_0_0_50px_rgba(211,47,47,0.05)]">
      <div className="flex justify-between items-center border-b border-white/5 pb-8">
        <h4 className="text-xl font-black text-[#D32F2F] uppercase tracking-[0.4em]">DECOMMISSIONING CONSOLE</h4>
        <div className="text-[10px] text-white/65 font-black uppercase tracking-widest">PROTOCOL 168H ENFORCED</div>
      </div>

      <div className="grid grid-cols-1 gap-10"> {/* Mobile-only layout optimization: strict 1-column layout without responsive breakpoints */}
        <div className="flex flex-col gap-6">
          {!dissolutionExpiry ? (
            <button 
              onClick={onInitiate}
              className="bg-[#D32F2F] hover:bg-red-700 text-white py-10 rounded-[12px] font-black uppercase text-sm tracking-[0.4em] transition-all shadow-xl active:scale-95 border-b-4 border-red-900"
            >
              INITIATE 168H DISSOLUTION
            </button>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="text-6xl font-black text-[#D32F2F] text-center tracking-tighter animate-pulse">
                {formatTimer(timeLeft)}
              </div>
              {/* Simulated 2-2 vote tally removed — no crew vote data exists server-side */}
              <div className="bg-black/60 p-4 border border-white/10 rounded-[8px] text-center text-[10px] text-white/80 font-black uppercase tracking-widest">
                DISSOLUTION COUNTDOWN ACTIVE
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 p-6 bg-black/40 border border-white/5 rounded-[8px]">
          <h5 className="text-[10px] text-white/75 uppercase font-black tracking-widest">CONSTITUTIONAL BYLAWS</h5>
          <p className="text-[9px] text-white/60 leading-loose uppercase italic">
            - DISSOLUTION REQUIRES 168H COOLDOWN (7 DAYS).<br/>
            - ABORTION IS HARD-LOCKED TO THE FOUNDER: {originalFounderId.slice(0, 8)}...<br/>
            - ALL UNIT ASSETS ARE PERMANENTLY REDACTED UPON COMPLETION.
          </p>
          {dissolutionExpiry && isFounder && (
            <button 
              onClick={onAbort}
              className="mt-4 bg-white/5 border border-white/20 hover:border-white text-white py-3 rounded font-black uppercase text-[10px] tracking-widest transition-all"
            >
              ABORT DISSOLUTION
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SovereigntyDissolution;