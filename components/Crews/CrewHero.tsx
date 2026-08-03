import React from 'react';
import { RegistryCrew } from './constants';

export const CharterModal: React.FC<{ manifesto: string; onClose: () => void }> = ({ manifesto, onClose }) => (
  <div className="fixed inset-0 z-[6000] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4" onClick={onClose}>
    <div className="bg-[#101014] border border-[#FFD700] p-5 max-w-[340px] w-full text-center shadow-[0_0_50px_rgba(255,215,0,0.2)] font-mono flex flex-col gap-4 rounded-[8px]" onClick={e => e.stopPropagation()}>
      <h3 className="text-lg font-black text-[#FFD700] uppercase tracking-widest border-b border-white/5 pb-3">THE UNIT CHARTER</h3>
      <div className="text-white text-xs leading-relaxed uppercase tracking-wider italic font-medium h-44 overflow-y-auto custom-scrollbar px-2">
        {manifesto}
      </div>
      <button onClick={onClose} className="w-full bg-[#FFD700] text-black py-2.5 font-black uppercase text-[10px] tracking-widest hover:bg-white transition-all rounded-[6px] shadow-md">ACKNOWLEDGED</button>
    </div>
  </div>
);

interface ZenithHUDProps {
  data: RegistryCrew;
  onShowCharter: () => void;
  isEmbassyMode?: boolean;
}

export const ZenithHUD: React.FC<ZenithHUDProps> = ({ data, onShowCharter, isEmbassyMode }) => (
  <div className="bg-[#16161E]/95 backdrop-blur-3xl border border-[#FF5E00] rounded-[8px] p-3.5 shadow-xl relative overflow-hidden flex flex-col gap-3 font-mono shadow-[inset_0_-10px_20px_rgba(128,0,0,0.2)] w-full">
    {/* ROW 1: EMBLEM AND MAIN IDENT */}
    <div className="flex items-center gap-2.5">
      <div className="w-[44px] h-[44px] flex-shrink-0 relative flex items-center justify-center bg-black/60 rounded-[6px] border border-white/5">
        <span className="text-2xl text-[#FFFF00] drop-shadow-[0_0_10px_rgba(255,255,0,0.5)] animate-pulse">{data.emblem || '🏴‍C'}</span>
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <h2 className="text-base font-black text-[#FFD700] uppercase tracking-tight leading-none truncate">{data.name}</h2>
        <span className="text-[#FF5E00] text-[8px] font-black uppercase tracking-widest mt-1">DOCKED: {data.clan_name || "LONE UNIT"}</span>
        <p className="text-[#FAFAFA] text-[8px] italic opacity-60 truncate mt-1 leading-normal font-medium">"{data.manifesto}"</p>
      </div>
    </div>

    {/* ROW 2: VITALS GRID */}
    <div className="grid grid-cols-3 gap-1.5 border-t border-white/5 pt-2.5 w-full">
      <div className="flex flex-col bg-white/5 py-1.5 px-1 rounded border border-white/5 items-center text-center">
        <span className="text-[7px] text-white/30 uppercase font-black tracking-wider">POWER</span>
        <span className="text-xs font-black text-[#FFFF00] tracking-tighter">{data.total_power.toLocaleString()}</span>
      </div>
      <div className="flex flex-col bg-white/5 py-1.5 px-1 rounded border border-white/5 items-center text-center">
        <span className="text-[7px] text-white/30 uppercase font-black tracking-wider">POPS</span>
        <span className="text-xs font-black text-[#FAFAFA] tracking-tighter">{data.members_count}/50</span>
      </div>
      <div className="flex flex-col bg-white/5 py-1.5 px-1 rounded border border-white/5 items-center text-center">
        <span className="text-[7px] text-white/30 uppercase font-black tracking-wider">MULT</span>
        <span className="text-xs font-black text-[#FFD700] tracking-tighter">{data.multiplier.toFixed(4)}x</span>
      </div>
    </div>

    {/* ROW 3: CHARTER BUTTON */}
    <div className="w-full">
      <button 
        onClick={(e) => {
          e.stopPropagation();
          onShowCharter();
        }} 
        className="w-full bg-transparent border border-[#FFD700] text-[#FFD700] py-2 text-[8px] font-black uppercase tracking-widest hover:bg-[#FFD700] hover:text-black transition-all rounded-[4px] shadow-[0_0_10px_rgba(255,215,0,0.1)] active:scale-95"
      >
        READ CHARTER
      </button>
    </div>
  </div>
);