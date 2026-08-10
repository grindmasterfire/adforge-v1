import React, { useState } from 'react';
import AcolyteRegistry from './AcolyteRegistry';
import UnitStandings from './UnitStandings';
import RaffleArchive from './RaffleArchive';

type StandingsTab = 'ACOLYTES' | 'CREWS' | 'CLANS' | 'RAFFLES';

/**
 * STANDINGS_LEDGER - THE RECONSTITUTION
 * Orchestrates the four primary forensic registries of the Federation.
 */
const StandingsLedger: React.FC = () => {
  const [subTab, setSubTab] = useState<StandingsTab>('ACOLYTES');

  const tabs: StandingsTab[] = ['ACOLYTES', 'CREWS', 'CLANS', 'RAFFLES'];

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-700">
      
      {/* INDUSTRIAL SUB-NAV */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setSubTab(t)}
            className={`px-6 py-3 rounded-[8px] text-[9px] font-black uppercase tracking-widest border transition-all ${
              subTab === t 
              ? 'bg-[#D32F2F] border-[#D32F2F] text-white shadow-[0_0_20px_rgba(211,47,47,0.3)]' 
              : 'bg-black/40 border-white/10 text-white/40 hover:text-white hover:border-white/30'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* REGISTRY VIEWPORT */}
      <div className="min-h-[600px]">
        {subTab === 'ACOLYTES' && <AcolyteRegistry />}
        {subTab === 'CREWS' && <UnitStandings mode="CREWS" />}
        {subTab === 'CLANS' && <UnitStandings mode="CLANS" />}
        {subTab === 'RAFFLES' && <RaffleArchive />}
      </div>

      {/* FORENSIC FOOTER */}
      <div className="p-8 border border-white/5 bg-black/20 rounded-[12px] text-center">
        {/* Copy pass: internal "NODES" identifier replaced with user-facing wording */}
        <p className="text-[9px] text-white/20 font-mono uppercase tracking-[0.4em] italic">
          "All standings are mirrored from the live ledger. Privacy protection is non-negotiable."
        </p>
      </div>
    </div>
  );
};

export default StandingsLedger;