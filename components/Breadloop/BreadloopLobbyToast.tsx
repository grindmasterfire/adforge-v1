import React from 'react';

interface BreadloopLobbyToastProps {
  missedCount: number;
  missedCoins: number;
}

/**
 * BreadloopLobbyToast
 * Purpose: Renders the missed session notifications and aggregated AMOE coins won in absence.
 * Canon Reference: Breadloop V2 — Missed earnings dashboard card.
 */
export const BreadloopLobbyToast: React.FC<BreadloopLobbyToastProps> = ({
  missedCount,
  missedCoins,
}) => {
  return (
    <div className="w-full bg-[#21222C] border border-white/5 rounded-lg p-4 mb-6 shadow-xl leading-normal text-left font-mono">
      {missedCount > 0 ? (
        <div>
          <div className="text-xs font-black text-[#FFD600] tracking-widest uppercase">
            YOU MISSED {missedCount} BREADLOOP SESSIONS
          </div>
          <div className="text-xs text-[#FAFAFA] mt-1">
            AMOE WINNINGS DURING YOUR ABSENCE:{' '}
            <span className="text-[#FFD600] font-bold">{missedCoins} COINS</span>
          </div>
        </div>
      ) : (
        <div className="text-xs text-[#FAFAFA]/40 font-bold uppercase tracking-widest text-center py-2">
          0 BREADLOOPS MISSED — YOU ARE CURRENT
        </div>
      )}
    </div>
  );
};
