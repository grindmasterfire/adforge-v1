import React from 'react';
import { toUSD } from '../../logic/physics';

interface LedgerNodeProps {
  balance: number;
  escrow: number;  // sponsor-funded coins waiting for the sponsor to pay AdForge
  pending: number; // raffle wins inside their 24h hold
}

/**
 * LEDGER_NODE - MOBILE FLUID TYPOGRAPHY
 * Solder: text-5xl on mobile to text-9xl on desktop.
 */
const LedgerNode: React.FC<LedgerNodeProps> = ({ balance, escrow, pending }) => {
  return (
    <div className="bg-[#21222C]/70 backdrop-blur-md border-4 border-[#FFD600] p-6 rounded-[12px] flex flex-col items-center relative shadow-[0_0_80px_rgba(255,214,0,0.15)] font-mono overflow-hidden"> {/* Mobile-only layout optimization: removed md breakpoint for padding */}
      {/* SCANLINE OVERLAY */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.01] to-transparent bg-[length:100%_4px] pointer-events-none" />

      {/* OFFICE MANDATE INTRO */}
      <p className="text-[9px] text-white/60 uppercase text-center mb-10 tracking-widest leading-loose max-w-2xl font-bold px-2 relative z-10"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
        "WELCOME TO YOUR PERSONAL DASHBOARD. MAINTAIN YOUR STREAK TO KEEP YOUR MULTIPLIERS HIGH AND YOUR PRODUCTION STEADY."
      </p>

      <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-[0.5em] mb-4 italic relative z-10">Available Balance</span> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
      
      {/* FLUID WINNER YELLOW READOUT */}
      <div className="text-6xl font-black text-[#FFF200] tracking-tighter mb-2 drop-shadow-[0_0_40px_rgba(255,242,0,0.4)] relative z-10"> {/* Mobile-only layout optimization: removed sm/md/lg breakpoints for font size */}
        {balance.toLocaleString()}
      </div>
      
      <div className="text-lg text-white/75 mb-8 font-black italic uppercase tracking-[0.3em] relative z-10"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
        ≈ ${toUSD(balance)} USD
      </div>

      {/* HELD COINS: not spendable yet, shown so nothing looks lost */}
      <div className="w-full flex flex-col gap-2 mb-8 relative z-10 text-[10px] font-black uppercase tracking-widest">
        <div className="flex justify-between border border-white/10 rounded-[8px] px-3 py-2">
          <span className="text-white/75">In escrow · waiting on sponsor</span>
          <span className="text-white">{escrow.toLocaleString()}</span>
        </div>
        <div className="flex justify-between border border-white/10 rounded-[8px] px-3 py-2">
          <span className="text-white/75">Raffle wins · released in 24h</span>
          <span className="text-white">{pending.toLocaleString()}</span>
        </div>
      </div>

      <div className="border-t border-white/10 pt-8 w-full text-center relative z-10">
        <p className="text-[7px] text-[#FFD600] uppercase tracking-[0.2em] font-black leading-relaxed max-w-lg mx-auto italic"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
          "MULTIPLIERS AND POWER COME FROM BANKED OFFERWALL COINS ONLY. RAFFLE AND BREADLOOP WINS BANK AT 1.00x."
        </p>
      </div>
    </div>
  );
};

export default LedgerNode;