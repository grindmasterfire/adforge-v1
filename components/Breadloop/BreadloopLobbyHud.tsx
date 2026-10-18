import React from 'react';

interface BreadloopLobbyHudProps {
  countdown: string;
  seatCount: number;
}

/**
 * BreadloopLobbyHud
 * Purpose: Renders the central 10-minute global window timer countdown and enrollment feedback.
 * Canon Reference: Breadloop V2 — Theater status HUD.
 */
export const BreadloopLobbyHud: React.FC<BreadloopLobbyHudProps> = ({
  countdown,
  seatCount,
}) => {
  return (
    <div className="w-full flex flex-col items-center justify-center p-8 bg-[#21222C]/40 border border-white/5 rounded-xl mb-6 shadow-inner font-mono">
      <div className="text-[#FFD600] text-6xl font-black tracking-widest drop-shadow-[0_0_12px_rgba(255,214,0,0.35)] animate-pulse">
        {countdown}
      </div>
      <div className="text-white/75 text-[10px] tracking-widest font-black uppercase mt-2">
        NEXT SHOWING
      </div>
      <div className="text-[#FF6D00] text-xs font-bold uppercase mt-5 tracking-wider text-center">
        {seatCount > 0
          ? `${seatCount} ACOLYTES HAVE CONFIRMED SEATS THIS SESSION`
          : '(--) ACOLYTES HAVE CONFIRMED SEATS'}
      </div>
    </div>
  );
};
