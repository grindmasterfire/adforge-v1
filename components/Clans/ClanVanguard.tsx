import React, { useRef, useMemo } from 'react';
import { ClanMember } from './constants';

/**
 * THE ALLIANCE VANGUARD ALGEBRA
 * Dynamic Solder: Calculated based on Actual Active Population.
 * Knights (⚔️): Strictly Top 5%.
 * Bannermen (🚩): Strictly Next 15%.
 * CO-OP EQUALITY LAW: Power scores are strictly redacted from visual display.
 */
export const calculateAllianceVanguard = (allMembers: ClanMember[]): { knights: ClanMember[], bannermen: ClanMember[], totalQuota: number } => {
  const count = allMembers.length;
  const knightQuota = Math.max(1, Math.floor(count * 0.05));
  const bannermanQuota = Math.max(1, Math.floor(count * 0.15));

  // Sort by Hill Score (Production + Stakes) to determine hierarchy
  const sorted = [...allMembers].sort((a, b) => b.hill_score - a.hill_score);

  const knights = sorted.slice(0, knightQuota).map(m => ({ ...m, clan_role: 'Knight' }));
  const bannermen = sorted.slice(knightQuota, knightQuota + bannermanQuota).map(m => ({ ...m, clan_role: 'Bannerman' }));

  return { knights, bannermen, totalQuota: knightQuota + bannermanQuota };
};

export const ClanVanguard: React.FC<{ members: ClanMember[] }> = ({ members }) => {
  const { knights, bannermen } = useMemo(() => calculateAllianceVanguard(members), [members]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'L' | 'R') => {
    if (scrollRef.current) {
      const offset = direction === 'L' ? -320 : 320;
      scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-col gap-6 font-mono">
      <div className="flex justify-between items-center px-2">
        <h4 className="text-[11px] font-black text-[#FFD600] uppercase tracking-[0.6em] italic">
          Clan Vanguard: The {knights.length} Knights
        </h4>
        <div className="flex gap-2">
          <button onClick={() => scroll('L')} className="w-10 h-10 bg-black/40 border border-white/10 hover:border-[#FFF200] text-white flex items-center justify-center rounded-[8px] transition-all shadow-lg active:scale-95 font-black">
            &lt;
          </button>
          <button onClick={() => scroll('R')} className="w-10 h-10 bg-black/40 border border-white/10 hover:border-[#FFF200] text-white flex items-center justify-center rounded-[8px] transition-all shadow-lg active:scale-95 font-black">
            &gt;
          </button>
        </div>
      </div>

      <div 
        ref={scrollRef}
        className="flex overflow-x-auto gap-6 pb-8 no-scrollbar snap-x snap-mandatory"
      >
        {knights.map(knight => (
          <div 
            key={knight.uid} 
            className="snap-center flex-shrink-0 w-72 bg-[#101014] border-2 border-[#FFF200] p-8 rounded-[12px] flex flex-col items-center gap-6 shadow-[0_0_40px_rgba(255,242,0,0.1)] transition-all hover:scale-105 group"
          >
            <div className="w-24 h-24 bg-black border-2 border-[#FFF200]/20 rounded-full flex items-center justify-center text-5xl shadow-[inset_0_0_20px_rgba(255,242,0,0.2)] group-hover:animate-pulse">
              ⚔️
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <span className="text-lg font-black text-white uppercase tracking-widest truncate w-full">
                {knight.alias}
              </span>
              <span className="text-[8px] text-white/75 font-mono">#{knight.uid.slice(0, 8).toUpperCase()}</span>
            </div>
            <div className="bg-[#FFF200] text-black px-6 py-2 rounded-[4px] font-black text-[10px] uppercase tracking-widest shadow-xl">
              KNIGHT_STATUS_VERIFIED
            </div>
          </div>
        ))}
      </div>

      <div className="bg-black/40 border border-white/5 p-6 rounded-[12px] flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[9px] text-white/60 uppercase font-black tracking-widest">
            Bannerman Status ({bannermen.length} Souls):
          </span>
          <div className="flex -space-x-2 mt-2">
            {bannermen.slice(0, 15).map(b => (
              <div key={b.uid} className="w-8 h-8 rounded-full bg-[#16161E] border border-white/10 flex items-center justify-center text-sm shadow-lg hover:z-50 transition-transform hover:scale-125" title={b.alias}>
                🚩
              </div>
            ))}
            {bannermen.length > 15 && (
              <div className="w-8 h-8 rounded-full bg-black/80 border border-white/10 flex items-center justify-center text-[9px] font-black text-white/75 italic">
                +{bannermen.length - 15}
              </div>
            )}
          </div>
        </div>
        <div className="text-right">
           <span className="text-[8px] text-white/10 uppercase font-black tracking-widest italic font-mono">[ POWER_SHIELD_REDACTED ]</span>
        </div>
      </div>
    </div>
  );
};
