import React, { useState } from 'react';
import { AcolyteData } from '../../../types';

interface IntelSolderProps {
  acolyte: AcolyteData | null;
  onPostMark: (intel: string) => void;
}

const IntelSolder: React.FC<IntelSolderProps> = ({ acolyte, onPostMark }) => {
  const [intel, setIntel] = useState('');
  const isAcolyte = acolyte?.role === 'Acolyte';
  const canPost = !isAcolyte && acolyte !== null;

  const handlePost = () => {
    if (!intel.trim()) return;
    onPostMark(intel);
    setIntel('');
  };

  if (isAcolyte) {
    return (
      <div className="bg-[#D32F2F]/5 border border-[#D32F2F]/20 p-6 rounded-[8px] flex items-center justify-center text-center">
        <span className="text-[9px] font-black text-[#D32F2F] uppercase tracking-[0.4em] animate-pulse">
          [ ACCESS GATED: RANK_REQUIRED_TO_POST_INTEL ]
        </span>
      </div>
    );
  }

  return (
    <div className="bg-black/40 border border-white/10 p-6 rounded-[12px] flex flex-col gap-4 font-mono">
      <div className="flex justify-between items-center">
        <span className="text-[9px] text-[#FFD600] font-black uppercase tracking-widest">
          ESTABLISH_MARK_PROTOCOL
        </span>
        <span className="text-[7px] text-white/20 uppercase font-bold">SENTINEL_MONITORING: ACTIVE</span>
      </div>
      
      <div className="flex gap-4">
        <textarea
          value={intel}
          onChange={(e) => setIntel(e.target.value.toUpperCase())}
          placeholder="INPUT INTEL FOR THIS OUTPOST..."
          className="flex-1 bg-black/60 border border-white/10 rounded-[8px] p-4 text-xs text-white outline-none focus:border-[#FFD600] shadow-inner resize-none h-16 uppercase"
        />
        <button
          onClick={handlePost}
          disabled={!intel.trim()}
          className="bg-[#D32F2F] hover:bg-red-700 text-white px-8 font-black uppercase text-[10px] tracking-widest rounded-[8px] transition-all active:scale-95 disabled:opacity-20 border-b-4 border-red-900"
        >
          [ POST ]
        </button>
      </div>
    </div>
  );
};

export default IntelSolder;