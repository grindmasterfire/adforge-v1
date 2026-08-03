import React from 'react';
import { motion } from 'motion/react';

interface BreadloopMissedModalProps {
  missedCount: number;
  missedCoins: number;
  onDismiss: () => void;
  onGoToBreadloop: () => void;
}

/**
 * BreadloopMissedModal
 * Purpose: Centered modal showing returning users missed Breadloop sessions and total coins won by peers.
 * Params: missedCount (number of offline sessions), missedCoins (unclaimed reward volume), onDismiss (close), onGoToBreadloop (navigation callback).
 * Canon Reference: Breadloop V2 — Missed sessions FOMO mechanics.
 */
export const BreadloopMissedModal: React.FC<BreadloopMissedModalProps> = ({
  missedCount,
  missedCoins,
  onDismiss,
  onGoToBreadloop,
}) => {
  
  // Combine actions to head directly to breadloop view
  const handleHeadToBreadloop = () => {
    onGoToBreadloop();
    onDismiss();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 font-mono text-center overflow-y-auto"
      id="breadloop-missed-modal-backstage"
    >
      <motion.div
        className="w-full max-w-md border-t-4 border-t-[#FF6D00] border-x border-b border-white/10 bg-[#21222C] p-6 rounded-b-[16px] rounded-t-[4px] relative overflow-hidden flex flex-col gap-6 shadow-[0_10px_35px_rgba(255,109,0,0.15)] text-left"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        id="missed-modal-card"
      >
        {/* Header row */}
        <div className="flex flex-col gap-1 border-b border-white/5 pb-3">
          <span className="text-[10px] text-[#FF6D00] font-black uppercase tracking-[0.25em]" id="modal-header-tag">
            {/* Bracket label removed — plain text only per standing rule */}
            BREADLOOP THEATER — ACTIVITY REPORT
          </span>
        </div>

        {/* Middle Display Section */}
        <div className="flex flex-col gap-4">
          <h3 className="text-xl font-black uppercase text-[#FFD600] tracking-wider leading-snug" id="modal-headline">
            {missedCount === 1 
              ? '1 SHOWING AIRED WHILE YOU WERE AWAY' 
              : `${missedCount} SHOWINGS AIRED WHILE YOU WERE AWAY`
            }
          </h3>

          <p className="text-sm font-bold text-[#FAFAFA] uppercase tracking-wide bg-black/20 p-3 rounded-[8px] border border-white/5" id="modal-fomo-amount">
            TOTAL COINS WON BY OTHER ACOLYTES: <span className="text-[#FFD600] font-black">{missedCoins.toLocaleString()} COINS</span>
          </p>

          {/* Educational rules layout with desaturated Ash Grey styling */}
          <div className="flex flex-col gap-1.5 border-t border-white/5 pt-3 text-[10px] text-white/50 uppercase font-semibold leading-relaxed" id="modal-educational-stats">
            <div className="flex gap-2 items-center">
              <span className="h-1.5 w-1.5 bg-[#FF6D00] rounded-full shrink-0" />
              <span>THE NEXT SHOWING FIRES EVERY 10 MINUTES.</span>
            </div>
            <div className="flex gap-2 items-center">
              <span className="h-1.5 w-1.5 bg-[#FFD600] rounded-full shrink-0" />
              <span>YOUR ELIGIBILITY RESETS EVERY 4 HOURS.</span>
            </div>
            <div className="flex gap-2 items-center">
              <span className="h-1.5 w-1.5 bg-white/30 rounded-full shrink-0" />
              <span>YOU GET UP TO 6 ENTRIES PER DAY.</span>
            </div>
          </div>
        </div>

        {/* Buttons Action Grid */}
        <div className="flex flex-col gap-3 mt-2" id="modal-action-dock">
          <button
            onClick={handleHeadToBreadloop}
            className="w-full bg-[#FF6D00] hover:bg-[#FF6D00]/90 active:scale-[0.99] font-black uppercase py-3.5 rounded-[8px] text-[11px] text-black tracking-[0.2em] transition text-center cursor-pointer font-bold shadow-lg"
            id="modal-btn-[#FF6D00]"
          >
            HEAD TO THE BREADLOOP
          </button>
          
          <button
            onClick={onDismiss}
            className="w-full border border-white/10 hover:bg-white/[0.03] active:scale-[0.99] font-black uppercase py-3 rounded-[8px] text-[10px] text-[#FAFAFA] tracking-[0.2em] transition text-center cursor-pointer"
            id="modal-btn-dismiss"
          >
            DISMISS
          </button>
        </div>
      </motion.div>
    </div>
  );
};
