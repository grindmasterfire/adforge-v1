import React from 'react';
import { AcolyteData } from '../../../types';

interface NetworkPowerWorksheetProps {
  acolyte: AcolyteData | null;
  tier2Count?: number;
  tier3Count?: number;
  tier4Count?: number;
}

/**
 * NETWORK_POWER_WORKSHEET
 * Solder: Industrial math list with recruit density counters.
 */
const NetworkPowerWorksheet: React.FC<NetworkPowerWorksheetProps> = ({ acolyte, tier2Count = 0, tier3Count = 0, tier4Count = 0 }) => {
  const tiers = [
    { label: "TIER 1 (DIRECT)", points: "+10 POWER POINTS", count: acolyte?.referral_count || 0 },
    { label: "TIER 2 (SECONDARY)", points: "+5 POWER POINTS", count: tier2Count },
    { label: "TIER 3 (TERTIARY)", points: "+3 POWER POINTS", count: tier3Count },
    { label: "TIER 4 (QUATERNARY)", points: "+2 POWER POINTS", count: tier4Count },
  ];

  return (
    <div className="flex flex-col gap-6 font-mono h-full justify-center">
      <div className="flex flex-col gap-3 border-y border-white/5 py-6">
        {tiers.map((t, i) => (
          <div key={i} className="flex justify-between items-center text-[11px] tracking-widest font-black group">
            <div className="flex items-center gap-3">
              <span className="text-white/40 group-hover:text-white/60 transition-colors uppercase">{t.label}:</span>
              <span className="text-[#FFD600] font-mono">({t.count})</span>
            </div>
            <span className="text-[#FFD600] font-mono">{t.points}</span>
          </div>
        ))}
      </div>
      
      <div className="bg-black/40 border border-[#FFD600]/20 p-4 rounded-[8px] text-center shadow-inner">
        <p className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest leading-relaxed font-mono">
          10,000 TOTAL NETWORK POWER = 1.25x MAX COEFFICIENT.
        </p>
      </div>
    </div>
  );
};

export default NetworkPowerWorksheet;