import React from 'react';
import { BOARD_FLAVOR } from '../../../constants/worldWallFlavor';

export const GembotCard: React.FC<{ boardId: string }> = ({ boardId }) => (
  <div className="bg-black border-2 border-dashed border-[#D32F2F]/60 p-8 rounded-[12px] shadow-2xl animate-in fade-in duration-700">
    <div className="flex items-center gap-3 mb-4">
      <div className="w-2 h-2 bg-[#D32F2F] animate-ping rounded-full" />
      {/* Copy pass: internal "GEMBOT INTEL" identifier replaced with user-facing "Platform Activity" */}
      <span className="text-[10px] font-black text-[#D32F2F] uppercase tracking-[0.4em]">Platform Activity</span>
    </div>
    <p className="text-[11px] text-white/90 leading-loose uppercase tracking-[0.1em] italic text-center mx-auto max-w-2xl font-mono">
      "{BOARD_FLAVOR[boardId] || "SIGNAL LOST: FLAVOR DATA NOT ACQUIRED."}"
    </p>
  </div>
);