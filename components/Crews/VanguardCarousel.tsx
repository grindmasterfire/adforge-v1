import React, { useRef } from 'react';
import { getRoleWeight, ROLE_WEIGHTS } from '../../logic/physics';

// ScoredMember interface with enforced protocol
export interface ScoredMember {
  uid: string;
  alias: string;
  role: string;
  power: number;
  sum_stakes: number;
  production_24h: number;
  inactiveDays: number;
  isBooted?: boolean;
  isMuted?: boolean;
  weight: number;
  hillScore: number;
  isVanguard: boolean;
  vanguardType?: 'KNIGHT' | 'BANNERMAN';
  summons_expiry?: number;
  // Canon (Bug #51): is_council added to ScoredMember
  is_council?: boolean;
}

/**
 * THE PYRAMID CALCULATION - BARON ALGEBRA SOLDER
 * Enforces strictly: Knight = 5%, Bannerman = 15% (Ceiling Law)
 */
export const calculateThePyramid = (rawMembers: any[]): ScoredMember[] => {
  const total = rawMembers.length;
  // BARON ALGEBRA: Ceiling Law Enforced
  const knightCount = Math.ceil(total * 0.05);
  const bannermanCount = Math.ceil(total * 0.15);

  const scored: ScoredMember[] = rawMembers.map(m => {
    let weight = getRoleWeight(m.role);
    
    // EROSION: 31-Day Law
    if (m.inactiveDays >= 31) weight = 0;

    return {
      ...m,
      weight,
      hillScore: (m.sum_stakes || 0) + ((m.production_24h || 0) * 2),
      isVanguard: false,
      isBooted: !!m.isBooted,
      isMuted: !!m.isMuted
    };
  });

  // Sort Acolytes by Hill Score for Vanguard assignment
  const eligible = [...scored]
    .filter(m => !['Founder', 'Co-Founder', 'Admin', 'Mod', 'Sergeant'].includes(m.role))
    .sort((a, b) => b.hillScore - a.hillScore);
  
  eligible.forEach((m, idx) => {
    const target = scored.find(s => s.uid === m.uid);
    if (target) {
      if (idx < knightCount) {
        target.isVanguard = true;
        target.vanguardType = 'KNIGHT';
        // Rank Solder: Knights weighted at 60
        if (target.weight < ROLE_WEIGHTS.Knight) target.weight = ROLE_WEIGHTS.Knight;
      } else if (idx < bannermanCount) {
        target.isVanguard = true;
        target.vanguardType = 'BANNERMAN';
        // Rank Solder: Bannermen weighted at 50
        if (target.weight < ROLE_WEIGHTS.Bannerman) target.weight = ROLE_WEIGHTS.Bannerman;
      }
    }
  });

  return scored;
};

export const VanguardCarousel: React.FC<{ members: ScoredMember[] }> = ({ members }) => {
  const carouselRef = useRef<HTMLDivElement>(null);

  const scrollCarousel = (dir: 'L' | 'R') => {
    if (carouselRef.current) {
      const scroll = 300;
      carouselRef.current.scrollBy({ left: dir === 'L' ? -scroll : scroll, behavior: 'smooth' });
    }
  };

  const vanguards = members
    .filter(m => m.isVanguard)
    .sort((a, b) => b.hillScore - a.hillScore);

  return (
    <div className="flex flex-col gap-4 relative font-mono">
      <div className="flex items-center justify-between px-2">
        <h4 className="text-[10px] font-black text-[#FFD700] uppercase tracking-widest italic">THE_HILL_VANGUARD</h4>
        <div className="flex gap-1.5">
           <button onClick={() => scrollCarousel('L')} className="bg-black/40 border border-white/10 w-7 h-7 flex items-center justify-center hover:bg-[#FFD700] hover:text-black transition-all rounded-[4px] font-black shadow text-xs">&lt;</button>
           <button onClick={() => scrollCarousel('R')} className="bg-black/40 border border-white/10 w-7 h-7 flex items-center justify-center hover:bg-[#FFD700] hover:text-black transition-all rounded-[4px] font-black shadow text-xs">&gt;</button>
        </div>
      </div>
      <div ref={carouselRef} className="flex overflow-x-auto gap-4 pb-4 custom-scrollbar snap-x snap-mandatory scroll-smooth no-scrollbar p-1">
        {vanguards.map(v => (
          <div key={v.uid} className={`snap-center flex-shrink-0 w-44 bg-[#101014] p-4 rounded-[8px] border shadow-xl flex flex-col items-center text-center gap-2 relative overflow-hidden transition-all hover:scale-102 ${v.vanguardType === 'KNIGHT' ? 'border-[#FFFF00] shadow-[0_0_20px_rgba(255,255,0,0.2)]' : 'border-[#FFFFFF]/25'}`}>
             <div className="absolute top-0 right-0 p-2 opacity-5 text-2xl">{v.vanguardType === 'KNIGHT' ? '⚔️' : '🚩'}</div>
             <div className={`w-12 h-12 bg-white/5 rounded-full flex items-center justify-center border text-xl ${v.vanguardType === 'KNIGHT' ? 'border-[#FFFF00]' : 'border-white/40'}`}>{v.vanguardType === 'KNIGHT' ? '⚔️' : '🚩'}</div>
             <span className="text-xs font-black text-white uppercase tracking-wider truncate w-full">{v.alias}</span>
             <div className="flex flex-col gap-0.5">
                <span className="text-[8px] text-white/30 uppercase font-black tracking-wider">HILL_SCORE</span>
                <span className={`text-lg font-black ${v.vanguardType === 'KNIGHT' ? 'text-[#FFFF00]' : 'text-white'}`}>{v.hillScore.toLocaleString()}</span>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};