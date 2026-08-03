import React from 'react';
import { toUSD } from '../../logic/physics';

interface LedgerNodeProps {
  balance: number;
  isArchitect: boolean;
}

/**
 * LEDGER_NODE - MOBILE FLUID TYPOGRAPHY
 * Solder: text-5xl on mobile to text-9xl on desktop.
 */
const LedgerNode: React.FC<LedgerNodeProps> = ({ balance, isArchitect }) => {
  return (
    <div className="bg-[#21222C]/70 backdrop-blur-md border-4 border-[#FFD600] p-6 rounded-[12px] flex flex-col items-center relative shadow-[0_0_80px_rgba(255,214,0,0.15)] font-mono overflow-hidden"> {/* Mobile-only layout optimization: removed md breakpoint for padding */}
      {/* SCANLINE OVERLAY */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.01] to-transparent bg-[length:100%_4px] pointer-events-none" />

      {/* OFFICE MANDATE INTRO */}
      <p className="text-[9px] text-white/60 uppercase text-center mb-10 tracking-widest leading-loose max-w-2xl font-bold px-2 relative z-10"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
        "WELCOME TO YOUR PERSONAL DASHBOARD. MAINTAIN YOUR STREAK TO KEEP YOUR MULTIPLIERS HIGH AND YOUR PRODUCTION STEADY."
      </p>

      <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-[0.5em] mb-4 italic relative z-10">Available Balance</span> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
      
      {isArchitect && (
        <div className="absolute top-4 right-4 bg-[#FFD600] text-black px-2 py-0.5 rounded text-[7px] font-black animate-pulse z-20">
          ARCHITECT_BYPASS
        </div>
      )}

      {/* FLUID WINNER YELLOW READOUT */}
      <div className="text-6xl font-black text-[#FFF200] tracking-tighter mb-2 drop-shadow-[0_0_40px_rgba(255,242,0,0.4)] relative z-10"> {/* Mobile-only layout optimization: removed sm/md/lg breakpoints for font size */}
        {balance.toLocaleString()}
      </div>
      
      <div className="text-lg text-white/40 mb-12 font-black italic uppercase tracking-[0.3em] relative z-10"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
        ≈ ${toUSD(balance)} USD
      </div>

      <div className="border-t border-white/10 pt-8 w-full text-center relative z-10">
        <p className="text-[7px] text-[#FFD600] uppercase tracking-[0.2em] font-black leading-relaxed max-w-lg mx-auto italic"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
          "MULTIPLIERS ARE APPLIED TO BANKED COINS FROM OFFERWALLS AND BREADLOOP EARNINGS ONLY."
        </p>
      </div>
    </div>
  );
};

export default LedgerNode;