import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { RaffleResult } from '../../types/breadloop';

interface WinnerCelebrationProps {
  prizeCoins: number;
  result: RaffleResult;
  onContinue: () => void;
}

/**
 * WinnerCelebration
 * Purpose: Centered, full-screen celebratory view shown strictly to the winner prior to receipt dismissal.
 * Params: prizeCoins (coins won in this window), result (RaffleResult containing outcome hashes), onContinue (triggered manually or after 4s timeout).
 * Canon Reference: Breadloop V2 Sealed Room — Winner Moment Pass 3.
 */
export const WinnerCelebration: React.FC<WinnerCelebrationProps> = ({
  prizeCoins,
  result,
  onContinue,
}) => {
  // Ref keeps the 4s timer from restarting on every parent re-render
  const continueRef = React.useRef(onContinue);
  continueRef.current = onContinue;
  useEffect(() => {
    // 4-second auto-advance timeout as mandated by the spec
    const timer = setTimeout(() => continueRef.current(), 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101014] p-4 font-mono text-center overflow-y-auto"
      id="winner-celebration-screen"
    >
      <motion.div
        className="w-full max-w-md border border-[#FFD600] bg-[#21222C]/90 p-8 rounded-[16px] relative overflow-hidden flex flex-col gap-6 items-center shadow-[0_0_30px_rgba(255,214,0,0.15)]"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        id="winner-card"
      >
        {/* Ambient top glowing layout */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#FFD600] to-transparent" />
        
        {/* Animated Gold pulsing overlay behind card */}
        <div className="absolute -inset-1 bg-[#FFD600]/5 rounded-[18px] blur-sm animate-pulse pointer-events-none" />

        <div className="flex flex-col gap-1 items-center">
          <span className="text-[10px] text-[#FF6D00] font-black uppercase tracking-[0.3em] font-sans">
            {/* Bracket label removed — plain text only per standing rule */}
          SEALED ROOM — WINDOW CLOSED
          </span>
          <h2 className="text-2xl font-black uppercase text-[#FFD600] tracking-widest mt-2">
            YOU WON
          </h2>
        </div>

        {/* Big prize display stack */}
        <div className="flex flex-col items-center gap-1 my-2">
          <motion.div 
            className="text-5xl font-black text-[#FFF200] leading-none tracking-tight filter drop-shadow-[0_0_10px_rgba(255,242,0,0.2)]"
            initial={{ y: 20 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 100 }}
            id="glorious-coin-jackpot"
          >
            {prizeCoins.toLocaleString()} COINS
          </motion.div>
          <span className="text-[10px] text-white/80 tracking-wider uppercase font-semibold mt-1">
            {/* Breadloop wins wait in escrow until the sponsor pays (settleArrears.ts) */}
            HELD IN ESCROW UNTIL THE SPONSOR PAYS
          </span>
        </div>

        {/* Cryptographic Verification Box */}
        <div className="w-full bg-black/40 border border-[#FFD600]/10 rounded-[8px] p-4 flex flex-col gap-3 text-left" id="crypto-verification-box">
          <div className="flex flex-col gap-1">
            <span className="text-[8px] text-[#FFD600] font-black uppercase tracking-widest">
              WINNING TICKET:
            </span>
            <span className="text-[10px] text-white/85 break-all select-all font-mono tracking-tight leading-tight">
              {result.winningTicketHash || 'N/A'}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[8px] text-[#FF6D00] font-black uppercase tracking-widest">
              DRUM HASH:
            </span>
            <span className="text-[10px] text-white/85 break-all select-all font-mono tracking-tight leading-tight">
              {result.drumHash || 'N/A'}
            </span>
          </div>
        </div>

        {/* 4-second Desaturated / Gold progress bar depleting */}
        <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden mt-2 relative">
          <motion.div 
            className="h-full bg-[#FFD600]"
            initial={{ width: "100%" }}
            animate={{ width: "0%" }}
            transition={{ duration: 4, ease: "linear" }}
          />
        </div>

        {/* Receipt trigger CTA button */}
        <button
          onClick={onContinue}
          className="w-full mt-4 bg-gradient-to-r from-[#FF6D00] to-[#FF5E00] hover:brightness-110 active:scale-[0.98] transition text-black font-black uppercase py-4 rounded-[12px] text-xs tracking-[0.2em] shadow-[0_4px_12px_rgba(255,109,0,0.2)] cursor-pointer"
          id="btn-view-receipt"
        >
          VIEW RECEIPT
        </button>
      </motion.div>
    </div>
  );
};
