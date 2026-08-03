import React, { useState } from 'react';
import { AcolyteData } from '../../../types';
import NetworkPowerWorksheet from './NetworkPowerWorksheet';

interface RecruitmentHubProps {
  acolyte: AcolyteData | null;
}

/**
 * RECRUITMENT_HUB - STRIKE 20 RE-SOLDER
 * Role: Human-centric control node for expansion.
 * Purged: ACTIVE_SOLDER_UPLINK, redundant labels.
 */
const RecruitmentHub: React.FC<RecruitmentHubProps> = ({ acolyte }) => {
  const [copied, setCopied] = useState(false);
  
  // RE-SOLDER: Read real referral_code field populated on user profile to properly route system attributes
  const eternalId = acolyte?.referral_code || "-------";
  const adLink = `adforge.win/join?ref=${eternalId}`;
  
  const totalPoints = acolyte?.referral_points || 0;
  // Coefficient Physics: 1.00 base + (points / 40000)
  const currentMult = 1.00 + (totalPoints / 40000);

  const handleCopy = () => {
    navigator.clipboard.writeText(adLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6 font-mono animate-in fade-in duration-500">
      
      {/* REFERRAL TREE SHARE LINK */}
      <div className="bg-[#21222C]/70 backdrop-blur-md p-6 border border-[#D32F2F] shadow-[0_0_20px_rgba(211,47,47,0.1)] rounded-[12px]">
        <h4 className="text-[10px] text-white/40 uppercase tracking-[0.4em] font-black mb-4 italic font-sans">REFERRAL TREE SHARE LINK</h4>
        <div className="flex flex-col gap-0 items-stretch overflow-hidden rounded-[8px] border border-white/10"> {/* Mobile-only layout optimization: strict vertical column layout */}
          <div className="bg-black/60 p-4 font-mono text-sm text-[#FFD600] break-words flex items-center shadow-inner">
            {adLink}
          </div>
          <button 
            onClick={handleCopy}
            className="bg-[#FFD600] hover:bg-[#FFF200] text-black font-black uppercase text-xs tracking-[0.3em] px-8 py-4 transition-all active:scale-95 whitespace-nowrap border-t border-black/20"
          >
            {copied ? "COPIED" : "COPY LINK"}
          </button>
        </div>
      </div>

      {/* REFERRAL MULTIPLIER GRID */}
      <div className="grid grid-cols-1 gap-6"> {/* Mobile-only layout optimization: strict single column grid layout without responsive breakpoints */}
        <div className="bg-black border-2 border-[#FFD600] p-8 flex flex-col items-center justify-center relative overflow-hidden rounded-[12px] shadow-2xl group"> {/* Mobile-only layout optimization: removed col-span breakpoint */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#FFD600]/5 to-transparent pointer-events-none" />
          <span className="text-[10px] text-[#FF5E00] font-black uppercase tracking-widest mb-4">REFERRAL MULTIPLIER</span>
          <div className="text-7xl font-black text-[#FFD600] mb-2 font-mono drop-shadow-[0_0_20px_rgba(255,214,0,0.3)]">
            {currentMult.toFixed(2)}x
          </div>
        </div>
        
        <div className="bg-[#21222C]/70 backdrop-blur-md border border-[#D32F2F] p-8 rounded-[12px] shadow-xl"> {/* Mobile-only layout optimization: removed col-span breakpoint */}
          <div className="flex justify-between items-end mb-4 px-1">
            <span className="text-[10px] text-white/60 font-black uppercase tracking-widest italic">Coefficient Worksheet</span>
          </div>
          
          {/* THE NETWORK POWER WORKSHEET SOLDER */}
          <NetworkPowerWorksheet />
        </div>
      </div>
    </div>
  );
};

export default RecruitmentHub;