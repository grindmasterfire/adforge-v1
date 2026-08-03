import React, { useState } from 'react';
import { AcolyteData } from '../../../types';
import { useBrain } from '../../../logic/brainfile';

interface AClassWorkstation {
  id: string;
  name: string;
  base: number;
  status: 'ACTIVE' | 'SUCCESS' | 'MAX PAYER';
  usdMilestone?: number; 
  iframe_url: string;
}

interface AClassWorkstationsProps {
  acolyte: AcolyteData | null;
}

/**
 * A_CLASS_SPONSORS
 * Simplified human-nomenclature header.
 * Updated: Sprint 14 compaction pass & filler removal (removed square decorative icon, removed static buff math display).
 */
const AClassWorkstations: React.FC<AClassWorkstationsProps> = ({ acolyte }) => {
  const { executeMilestoneHandshake } = useBrain();
  const [arbitragedId, setArbitragedId] = useState<string | null>(null);
  const buff = acolyte?.multiplier || 1.0;

  const workstations: AClassWorkstation[] = [
    { id: 'A1', name: 'ADGATE STRIKE', base: 5000, status: 'MAX PAYER', usdMilestone: 5, iframe_url: 'https://wall.adgaterewards.com/placeholder' },
    { id: 'A2', name: 'REV_U RAID', base: 12500, status: 'SUCCESS', usdMilestone: 10, iframe_url: 'https://publishers.revenueuniverse.com/wall/placeholder' },
    { id: 'A3', name: 'OFFERTORO NODE', base: 3200, status: 'ACTIVE', usdMilestone: 3, iframe_url: 'https://www.offertoro.com/ifr/show/placeholder' },
    { id: 'A4', name: 'LOOT EXTRACTION', base: 7800, status: 'SUCCESS', iframe_url: 'https://loot.tv/wall/placeholder' },
    { id: 'A5', name: 'BITLABS SURVEY', base: 1500, status: 'ACTIVE', iframe_url: 'https://bitlabs.ai/wall/placeholder' },
    { id: 'A6', name: 'MM_WALL PULSE', base: 9000, status: 'MAX PAYER', usdMilestone: 20, iframe_url: 'https://mm-wall.com/placeholder' },
  ];

  const handleArbitrage = async (wall: AClassWorkstation) => {
    if (!wall.usdMilestone) return;
    // Updated to pass wall.id instead of usdMilestone for secure server-side validation - Sprint 14
    const error = await executeMilestoneHandshake(wall.id, wall.name);
    if (error) {
      alert(error);
    } else {
      setArbitragedId(wall.id);
      setTimeout(() => setArbitragedId(null), 3000);
    }
  };

  return (
    <section className="flex flex-col gap-6 font-mono">
      <div className="flex items-center gap-3 px-2">
        {/* Sprint 14 filler pass: removed dead square decorative icon */}
        <h4 className="text-[14px] font-black uppercase tracking-[0.5em] text-white/40 italic">A-CLASS SPONSORS</h4>
      </div>
      
      <div className="grid grid-cols-1 gap-4">
        {workstations.map((wall) => {
          const isArbitraged = arbitragedId === wall.id;
          
          return (
            <div 
              key={wall.id} 
              // Sprint 14 compaction pass: removed h-[360px] and hover:scale-[1.02], padding p-4 -> p-3 to match S-Class compactness
              className={`bg-[#16161E]/90 border rounded-[12px] flex flex-col p-3 transition-all cursor-pointer group shadow-2xl ${
                isArbitraged 
                  ? 'border-[#FFF200] shadow-[0_0_40px_rgba(255,242,0,0.4)] animate-pulse' 
                  : 'border-[#D32F2F]/40 hover:border-[#D32F2F]'
              }`}
            >
              {/* Sprint 14 compaction pass: removed decorative thumbnail block; sponsor name, base, and status moved into a compact header row */}
              <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2">
                <h5 className="text-[14px] font-black text-white uppercase tracking-wider group-hover:text-[#FFD600] transition-colors">{wall.name}</h5>
                <span className={`text-[8px] font-black px-2 py-0.5 border rounded-[4px] uppercase tracking-widest ${
                  wall.status === 'MAX PAYER' ? 'text-[#FFD600] border-[#FFD600]/40' : 
                  (wall.status === 'SUCCESS' ? 'text-[#00FF00] border-[#00FF00]/40' : 'text-white/40 border-white/20')
                }`}>
                  {wall.status}
                </span>
              </div>

              <div className="flex flex-col flex-1 px-1">
                {/* Sprint 14 compaction pass: EST. TOTAL is the visual hero, bigger, bolder, top-line */}
                {/* Sprint 14 filler pass: removed redundant BASE/BUFF math layout line */}
                <div className="flex flex-col gap-1 mb-3">
                  <span className="text-[16px] text-[#FFD600] font-black uppercase tracking-wide">
                    {Math.floor(wall.base * buff).toLocaleString()} <span className="text-[9px] opacity-60">COINS EST.</span>
                  </span>
                </div>
                
                {/* Sprint 14 compaction pass: strip brackets, remove tap caption, START full-width button */}
                <div className="mt-auto flex flex-col gap-2 pt-3 border-t border-white/5">
                  {wall.usdMilestone && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleArbitrage(wall); }}
                      className="w-full bg-[#FFF200]/5 hover:bg-[#FFF200] text-[#FFF200] hover:text-black text-[9px] font-black uppercase py-2 rounded-[6px] border border-[#FFF200]/30 transition-all active:scale-95"
                    >
                      COMPLETE WITH COINS (-20%)
                    </button>
                  )}
                  <button 
                    onClick={(e) => { e.stopPropagation(); window.open(wall.iframe_url, '_blank'); }}
                    className="w-full bg-white/5 hover:bg-[#D32F2F] text-[#FAFAFA] text-[10px] font-black uppercase py-2 rounded-[6px] border border-white/10 transition-all active:scale-95 shadow-lg group-hover:border-[#D32F2F]"
                  >
                    START
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default AClassWorkstations;