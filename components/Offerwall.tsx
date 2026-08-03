/**
 * UNIT 18.3: OFFERWALL MONITORS (MOBILE-ONLY INTEGRATION)
 * Protocol: Responsive full-bleed content wrapping.
 * Updated: Removed legacy desktop max-width constraints, applied strict mobile-first grids.
 */
import React from 'react';
import RoomShell from './RoomShell';
import { useBrain } from '../logic/brainfile';
import { COIN_VAL } from '../logic/physics';

interface SClassMatrix { id: string; name: string; fillRate: string; nodes: number; uptime: string; hasOfferwall: boolean; }

interface AClassWorkstation { id: string; name: string; base: number; status: 'ACTIVE' | 'SUCCESS' | 'MAX PAYER'; }

interface CommunityMark { alias: string; role: 'Founder' | 'Sergeant' | 'Mod' | 'Admin' | 'Acolyte'; isTop100?: boolean; intel: string; }

interface BClassOutpost { id: string; name: string; marks: CommunityMark[]; }

const Offerwall: React.FC = () => {
  const { acolyte } = useBrain();
  const buff = acolyte?.multiplier || 1.0;

  const sClassMatrices: SClassMatrix[] = [
    { id: 'SDK-X1', name: 'UNITY EXTRACTION MATRIX', fillRate: '98.4%', nodes: 1402, uptime: '99.9%', hasOfferwall: true },
    { id: 'SDK-X2', name: 'ADCOLONY CONDUIT', fillRate: '94.1%', nodes: 890, uptime: '99.7%', hasOfferwall: false },
    { id: 'SDK-X3', name: 'IRONSOURCE CORE', fillRate: '96.8%', nodes: 2104, uptime: '99.8%', hasOfferwall: true },
  ];

  const aClassWorkstations: AClassWorkstation[] = [
    { id: 'A1', name: 'ADGATE STRIKE', base: 5000, status: 'MAX PAYER' },
    { id: 'A2', name: 'REV_U RAID', base: 12500, status: 'SUCCESS' },
    { id: 'A3', name: 'OFFERTORO NODE', base: 3200, status: 'ACTIVE' },
    { id: 'A4', name: 'LOOT EXTRACTION', base: 7800, status: 'SUCCESS' },
    { id: 'A5', name: 'BITLABS SURVEY', base: 1500, status: 'ACTIVE' },
    { id: 'A6', name: 'MM_WALL PULSE', base: 9000, status: 'MAX PAYER' },
  ];

  const bClassOutposts: BClassOutpost[] = [
    { 
      id: 'B1', 
      name: 'TWITTER INTEL OUTPOST', 
      marks: [
        { alias: 'Founder_Prime', role: 'Founder', intel: 'STABLE TUNNEL. VOUCHED FOR RECRUITMENT.' },
        { alias: 'SERGEANT_STRIKE', role: 'Sergeant', isTop100: true, intel: 'ELITE VOUCH. HIGH CONVERSION DETECTED ON MOBILE TASKS.' }
      ] 
    },
    { 
      id: 'B2', 
      name: 'DISCORD COMMAND OUTPOST', 
      marks: [
        { alias: 'Shadow_Walker', role: 'Mod', intel: 'VOUCHED. SYNC YOUR HANDSHAKE HERE FOR ROLE BUFFS.' }
      ] 
    }
  ];

  const getRoleColor = (role: string) => {
    switch(role) {
      case 'Founder': return 'text-[#FFD600]';
      case 'Admin': return 'text-[#FF6D00]';
      case 'Mod': return 'text-[#D32F2F]';
      case 'Sergeant': return 'text-white';
      default: return 'text-white/40';
    }
  };

  return (
    <RoomShell title="OFFERWALL">
      {/* Mobile-only layout optimization: removed legacy desktop max-width constraint to prevent horizontal clipping */}
      <div className="font-mono text-white flex flex-col h-full w-full space-y-12 pb-20">
        
        {/* S-CLASS: THE MATRICES (PRODUCTION MONITORS) */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-2 h-2 bg-[#FFD600] animate-pulse rounded-sm shadow-[0_0_8px_#FFD600]"></div>
            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-[#FFD600] italic">S-Class Extraction Matrices</h4>
          </div>
          <div className="grid grid-cols-1 gap-6"> {/* Breakpoint removed — mobile-only at 375px, no responsive variants */}
            {sClassMatrices.map((matrix) => (
              <div key={matrix.id} className="bg-[#16161E]/90 border border-[#D32F2F] p-6 rounded-[12px] shadow-[0_0_20px_rgba(211,47,47,0.1)] flex flex-col gap-6 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.01] to-transparent bg-[length:100%_2px] pointer-events-none z-0"></div>
                
                <div className="flex justify-between items-start z-10">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-white/20 uppercase font-black tracking-widest mb-1">{matrix.id}</span>
                    <h3 className="text-xl font-black text-white uppercase tracking-wider group-hover:text-[#FFD600] transition-colors">{matrix.name}</h3>
                  </div>
                  {matrix.hasOfferwall && (
                    <button onClick={() => {}} className="bg-[#FFD600] text-black px-6 py-2 font-black text-[9px] uppercase tracking-widest rounded-[4px] hover:bg-[#FFF200] transition-all shadow-[0_4px_10px_rgba(255,214,0,0.2)] active:scale-95">
                      GO TO OFFER
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-white/5 pt-6 z-10 font-mono">
                  <div className="flex flex-col bg-white/[0.02] p-3 rounded-[8px] border border-white/5">
                    <span className="text-[8px] text-white/30 uppercase font-bold mb-1">FILL RATE</span>
                    <span className="text-sm font-black text-[#00FF00] tracking-tighter">{matrix.fillRate}</span>
                  </div>
                  <div className="flex flex-col bg-white/[0.02] p-3 rounded-[8px] border border-white/5">
                    <span className="text-[8px] text-white/30 uppercase font-bold mb-1">NODES</span>
                    <span className="text-sm font-black text-white tracking-tighter">{matrix.nodes.toLocaleString()}</span>
                  </div>
                  <div className="flex flex-col bg-white/[0.02] p-3 rounded-[8px] border border-white/5">
                    <span className="text-[8px] text-white/30 uppercase font-bold mb-1">UPTIME</span>
                    <span className="text-sm font-black text-[#FFD600] tracking-tighter">{matrix.uptime}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* A-CLASS: PRODUCTION FLOOR (FREECASH STYLE GRID) */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-2 h-2 bg-white/40 rounded-sm"></div>
            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-white/40">A-Class Production Workstations</h4>
          </div>
          <div className="grid grid-cols-2 gap-4"> {/* Mobile-only layout optimization: strict 2-column grid configuration without responsive breakpoints */}
            {aClassWorkstations.map((wall) => (
              <div key={wall.id} className="bg-[#16161E]/80 backdrop-blur-md border border-[#D32F2F] rounded-[12px] flex flex-col p-3 transition-all hover:scale-[1.02] cursor-pointer group shadow-[0_8px_30px_rgba(0,0,0,0.5)] h-[280px]">
                {/* ICON AREA NODE */}
                <div className="relative w-full aspect-video bg-[#21222C] rounded-[8px] overflow-hidden flex items-center justify-center border border-white/5 mb-3">
                  <div className="text-white/10 font-black text-xs uppercase tracking-widest">{wall.name.split(' ')[0]}</div>
                  
                  {/* REWARD PILL (BOTTOM-RIGHT) */}
                  <div className="absolute bottom-2 right-2 bg-[#FFD600] text-black px-2 py-1 rounded-[4px] font-black text-[10px] shadow-lg font-mono flex items-center gap-1">
                    {wall.base.toLocaleString()} <span className="text-[7px] opacity-60">COINS</span>
                  </div>

                  {/* STATUS OVERLAY */}
                  <div className="absolute top-2 left-2">
                    <span className={`text-[7px] font-black px-1.5 py-0.5 border rounded-[3px] uppercase tracking-tighter ${wall.status === 'MAX PAYER' ? 'text-[#FFD600] border-[#FFD600]/40 bg-black/40' : (wall.status === 'SUCCESS' ? 'text-[#00FF00] border-[#00FF00]/40 bg-black/40' : 'text-white/40 border-white/20 bg-black/40')}`}>
                      {wall.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col flex-1 px-1">
                  <h5 className="text-[11px] font-black text-white uppercase tracking-wider mb-1 group-hover:text-[#FFD600] transition-colors">{wall.name}</h5>
                  <p className="text-[8px] text-white/40 uppercase font-bold tracking-widest mb-3">Est. Total: {Math.floor(wall.base * buff).toLocaleString()} Coins</p>
                  
                  <div className="mt-auto flex justify-between items-center">
                    <span className="text-[8px] text-white/20 font-mono italic">TAP_TO_START_RAID</span>
                    <button className="bg-white/5 hover:bg-[#D32F2F] text-[9px] font-black uppercase px-4 py-1.5 rounded-[4px] border border-white/10 transition-all active:scale-95 group-hover:border-[#D32F2F] group-hover:text-white">
                      {/* Bracket label removed — plain text only per standing rule */}
                      START
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* B-CLASS: COMMUNITY OUTPOSTS (MARKS FEED) */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-2 h-2 bg-[#FFD600] rounded-sm"></div>
            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-[#FFD600]">Community Outposts</h4>
          </div>
          <div className="grid grid-cols-1 gap-6"> {/* Mobile-only layout optimization: strict single column layout configuration without responsive breakpoints */}
            {bClassOutposts.map((outpost) => (
              <div key={outpost.id} className="bg-[#16161E] border border-[#D32F2F] rounded-[12px] p-6 flex flex-col gap-6 shadow-[inset_0_0_30px_rgba(0,0,0,0.4)]">
                <div className="flex justify-between items-center border-b border-white/5 pb-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-[#FFD600] uppercase font-black">{outpost.name}</span>
                    <span className="text-[8px] text-white/40 uppercase font-bold tracking-widest">verified link</span>
                  </div>
                  <div className="bg-[#D32F2F]/10 border border-[#D32F2F]/30 px-3 py-1 rounded-[4px]">
                    <span className="text-[8px] text-[#D32F2F] font-black uppercase tracking-widest">GEMBOT VERIFIED</span>
                  </div>
                </div>
                
                <div className="flex flex-col gap-3">
                  <span className="text-[9px] text-white/20 uppercase font-black tracking-widest italic">Community Marks</span>
                  <div className="flex flex-col gap-2">
                    {outpost.marks.map((mark, midx) => (
                      <div 
                        key={midx} 
                        className={`bg-black/40 p-3 rounded-[12px] border border-white/5 flex flex-col gap-2 hover:border-white/10 transition-colors ${mark.isTop100 ? 'border-[#FFF200]/30 shadow-[0_0_15px_rgba(255,242,0,0.15)]' : ''}`}
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className={`text-[9px] font-black uppercase tracking-widest font-mono ${getRoleColor(mark.role)}`}>
                              {/* Bracket label removed — plain text only per standing rule */}
                              {mark.role} {mark.alias}
                            </span>
                            {mark.isTop100 && (
                              <span className="text-[8px] text-black bg-[#FFF200] px-1.5 py-0.5 font-black rounded-[2px] animate-pulse shadow-[0_0_8px_rgba(255,242,0,0.4)]">
                                TOP 100
                              </span>
                            )}
                          </div>
                          <span className="text-[8px] text-[#00FF00]/40 uppercase font-bold font-mono">VOUCHED</span>
                        </div>
                        <p className="text-[10px] text-white/60 leading-relaxed italic font-mono">"{mark.intel}"</p>
                      </div>
                    ))}
                  </div>
                </div>
                
                <button onClick={() => {}} className="w-full mt-2 bg-[#D32F2F] hover:bg-[#FF0000] text-white font-black py-4 uppercase text-[10px] tracking-[0.4em] rounded-[8px] border border-white/10 transition-all active:scale-95">
                  {/* Bracket label removed — plain text only per standing rule */}
                  EXPLORE ROUTE
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* PHYSICS FOOTER PURGE */}
        <div className="p-10 border border-[#D32F2F] bg-[#16161E]/90 rounded-[12px] mt-10 shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-3 h-3 bg-[#FFD600] rotate-45"></div>
            <h5 className="text-[12px] font-black uppercase tracking-[0.5em] text-[#FFD600]">The Physics of Production</h5>
          </div>
          <p className="text-[10px] text-white/70 font-mono uppercase leading-loose tracking-[0.1em] italic">
            Offerwall rewards and Milestones are fixed base payouts. Your daily multiplier—driven by your breadloop, crew, and referral coefficients—is applied strictly to banked coins during ledger settlement. Base production is the foundation; the multiplier is your bonus for consistency and unit power.
          </p>
          <div className="mt-8 pt-6 border-t border-white/5 text-center">
             <p className="text-[8px] text-white/20 uppercase tracking-[0.3em] font-black">
               ADFORGE SENTINEL V1.3 // ALL EXTRACTION PROTOCOLS SECURED
             </p>
          </div>
        </div>

      </div>
    </RoomShell>
  );
};

export default Offerwall;