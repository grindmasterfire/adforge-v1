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
    { label: "TIER 1 (DIRECT)", points: "+10 NETWORK POINTS", count: acolyte?.referral_count || 0 },
    // Server headcounts (referral.ts) first; the live roster counts are capped by query limits
    { label: "TIER 2 (SECONDARY)", points: "+5 NETWORK POINTS", count: acolyte?.network_t2_count ?? tier2Count },
    { label: "TIER 3 (TERTIARY)", points: "+3 NETWORK POINTS", count: acolyte?.network_t3_count ?? tier3Count },
    { label: "TIER 4 (QUATERNARY)", points: "+2 NETWORK POINTS", count: acolyte?.network_t4_count ?? tier4Count },
  ];

  return (
    <div className="flex flex-col gap-6 font-mono h-full justify-center">
      <div className="flex flex-col gap-3 border-y border-white/5 py-6">
        {tiers.map((t, i) => (
          <div key={i} className="flex justify-between items-center text-[11px] tracking-widest font-black group">
            <div className="flex items-center gap-3">
              <span className="text-white/75 group-hover:text-white/60 transition-colors uppercase">{t.label}:</span>
              <span className="text-[#FFD600] font-mono">({t.count})</span>
            </div>
            <span className="text-[#FFD600] font-mono">{t.points}</span>
          </div>
        ))}
      </div>

      {/* NETWORK POWER TOTAL — shows cumulative referral_points and progress to 10K ceiling */}
      <div className="flex flex-col gap-3 border-y border-white/5 py-6">
        <div className="text-[10px] text-white/75 uppercase tracking-widest font-black">NETWORK POINTS</div>

        <div className="flex justify-between items-center mb-3">
          <span className="text-[12px] font-black text-[#FFD600]">{acolyte?.referral_points || 0} / 10,000</span>
          <span className="text-[10px] text-white/75">{Math.round(((acolyte?.referral_points || 0) / 10000) * 100)}%</span>
        </div>

        <div className="h-3 bg-black/40 border border-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#D32F2F] to-[#FFD600] transition-all duration-500"
            style={{ width: `${Math.min(100, ((acolyte?.referral_points || 0) / 10000) * 100)}%` }}
          />
        </div>
      </div>

      <div className="bg-black/40 border border-[#FFD600]/20 p-4 rounded-[8px] text-center shadow-inner">
        <p className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest leading-relaxed font-mono">
          10,000 NETWORK POINTS = THE FULL +0.25 REFERRAL DELTA. NETWORK POINTS FEED YOUR MULTIPLIER ONLY — THEY ARE NOT POWER.
        </p>
      </div>
    </div>
  );
};

export default NetworkPowerWorksheet;