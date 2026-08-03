import React, { useState, useMemo } from 'react';
import { ClanMember } from './constants';
import { AllianceStrip } from './AllianceStrip';
import { getModminTally } from './FederationAlgebra';

interface RosterOverlayProps {
  sigil: { category: string; id: string };
  onClose: () => void;
  members: ClanMember[];
  viewerWeight: number;
  viewerUid: string;
  onAction: (targetUid: string, action: string, payload?: any) => void;
  isArchitect?: boolean;
}

/**
 * RosterOverlay Component
 * 
 * Implements the pull-up sliding deck overlay that houses active federation tiers.
 * Houses two distinct sub-lists:
 * 1. Elite Officers Stream (King, Founder, Sergeant, Mod, Admin): Rendered on the primary plane.
 * 2. Acolyte Stream (Commoner nodes): Hidden inside an expandable toggle tray to optimize vertical density.
 * 
 * Calculations & The 180 Law:
 * - Computes officer quotas (modminCensus) against strict federation ceilings.
 * - Caps officer promotions when limits are reached to maintain structural balance.
 */
export const RosterOverlay: React.FC<RosterOverlayProps> = ({ 
  sigil, onClose, members, viewerWeight, viewerUid, onAction, isArchitect = false 
}) => {
  const [showAll, setShowAll] = useState(false);
  const isCouncilDeck = sigil.category === 'COUNCIL';
  const isCrewDeck = sigil.category === 'CREW';
  const isVeteranDeck = sigil.category === 'SERGEANT';
  const isOfficerDeck = sigil.category === 'OFFICER';
  const isVanguardDeck = sigil.category === 'VANGUARD';

  // 180 LAW: TRACK TOTAL FEDERATION OFFICERS (EXCLUDING NCO SERGEANTS)
  const modminCensus = useMemo(() => getModminTally(members as any), [members]);

  // Filter members based on category or unit ID
  const filteredMembers = members.filter(m => {
    if (isCrewDeck) return m.crew_name === sigil.id || m.uid.startsWith(sigil.id);
    
    const roleStr = (m.clan_role || m.role || '').toUpperCase();
    const weight = m.weight;

    // Strike 11.4: Officer Chamber strictly MOD/ADMIN. Veteran strictly SERGEANT.
    if (isVeteranDeck) return weight === 90 || roleStr === 'SERGEANT';
    if (isOfficerDeck) return (weight === 70 || weight === 80) && (roleStr === 'MOD' || roleStr === 'ADMIN');
    if (isCouncilDeck) return weight === 100 || (roleStr === 'KING' || roleStr === 'FOUNDER' || roleStr === 'COUNCIL');
    if (isVanguardDeck) {
      // Vanguard Deck pulls anyone with ⚔️ or 🚩 status regardless of rank
      const isK = (m as any).vanguard_rank === 'KNIGHT' || (m as any).clan_role === 'Knight';
      const isB = (m as any).vanguard_rank === 'BANNERMAN' || (m as any).clan_role === 'Bannerman';
      return isK || isB;
    }
    
    return false;
  });

  // Sort the filtered list of members by power descending
  const sortedMembers = useMemo(() => {
    return [...filteredMembers].sort((a, b) => {
      // Fix: Explicitly use comparator parameters a and b instead of free variable m to avoid sorting bugs
      return b.power - a.power;
    });
  }, [filteredMembers]);

  // Elite grouping for crew decks: Strictly clinical ranks MOD/ADMIN/SERGEANT/KING
  const elites = isCrewDeck 
    ? sortedMembers.filter(m => {
        const weight = m.weight;
        const roleStr = (m.clan_role || m.role || '').toUpperCase();
        return weight >= 70 || ['Founder', 'Council', 'Sergeant', 'Admin', 'Mod'].includes(m.role);
      })
    : sortedMembers;
    
  const acolytes = isCrewDeck 
    ? sortedMembers.filter(m => !elites.find(e => e.uid === m.uid))
    : [];

  const borderColor = isCouncilDeck ? 'border-[#FFD600]' : (isVeteranDeck ? 'border-[#D32F2F]' : (isVanguardDeck ? 'border-[#FFF200]' : 'border-[#FF5E00]'));
  const titleColor = isCouncilDeck ? 'text-[#FFD600]' : (isVanguardDeck ? 'text-[#FFF200]' : 'text-white');

  // Breakpoint removed — mobile-only at 375px, no responsive variants
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center p-4 animate-in fade-in duration-300">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-xl cursor-pointer" 
        onClick={onClose}
      />

      <div className={`relative w-full max-w-4xl bg-[#16161E]/95 border-2 rounded-[12px] shadow-[0_-20px_80px_rgba(0,0,0,0.8)] flex flex-col h-[85vh] overflow-hidden animate-in slide-in-from-bottom-full duration-500 ${borderColor}`}>
        
        <header className="p-6 border-b border-white/5 flex justify-between items-center bg-black/20 shrink-0 font-mono">
          <div className="flex flex-col gap-1">
            <h3 className={`text-xl font-black uppercase tracking-[0.4em] ${titleColor}`}>
              {sigil.id.replace('_', ' ')} Roster
            </h3>
            <div className="flex items-center gap-4">
              {isOfficerDeck && (
                <span className="text-[10px] text-[#FF5E00] font-black uppercase tracking-widest">
                  OFFICER QUOTA: {modminCensus.count} / {modminCensus.ceiling}
                </span>
              )}
              {isVeteranDeck && (
                <span className="text-[10px] text-[#D32F2F] font-black uppercase tracking-widest">
                  VETERAN NCO REGISTRY
                </span>
              )}
              {isCouncilDeck && (
                <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-widest">
                  COUNCIL SEATS: {sortedMembers.length} / 45
                </span>
              )}
              {isVanguardDeck && (
                <span className="text-[10px] text-[#FFF200] font-black uppercase tracking-widest">
                  VANGUARD BARONS: {sortedMembers.length} / 91
                </span>
              )}
              {modminCensus.isCapped && isOfficerDeck && (
                <span className="text-[8px] bg-[#FFD600] text-black px-2 py-0.5 rounded font-black uppercase animate-pulse">
                  OFFICER_CEILING_MET
                </span>
              )}
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-[#D32F2F] font-black uppercase text-[11px] tracking-[0.3em] hover:text-white transition-colors border border-[#D32F2F]/30 px-4 py-2 rounded-[6px] bg-red-950/10"
          >
            Close Deck
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-4">
          <div className="flex flex-col gap-2">
            <span className="text-[9px] text-white/20 uppercase font-black tracking-[0.5em] px-2 mb-2 italic">
              {isCrewDeck ? 'Unit Officers' : 'Primary Roster'}
            </span>
            <div className="flex flex-col gap-2">
              {elites.map(m => (
                <AllianceStrip 
                  key={m.uid} 
                  member={m} 
                  viewerWeight={viewerWeight} 
                  viewerUid={viewerUid}
                  isCapped={modminCensus.isCapped}
                  onAction={onAction}
                  isArchitect={isArchitect}
                />
              ))}
              {elites.length === 0 && (
                <div className="p-10 text-center opacity-10 uppercase text-[10px] tracking-[1em] italic font-mono">Empty Ledger</div>
              )}
            </div>
          </div>

          {isCrewDeck && acolytes.length > 0 && (
            <div className="flex flex-col gap-2 pt-4">
              {!showAll ? (
                <button 
                  onClick={() => setShowAll(true)}
                  className="w-full bg-[#FFD600]/5 border border-[#FFD600]/30 hover:bg-[#FFD600]/10 text-[#FFD600] py-6 rounded-[8px] font-black uppercase text-[11px] tracking-[0.5em] transition-all shadow-xl"
                >
                  [ VIEW {acolytes.length} ACOLYTES ]
                </button>
              ) : (
                <>
                  <span className="text-[9px] text-white/20 uppercase font-black tracking-[0.5em] px-2 mb-2 italic">Commoner Nodes</span>
                  <div className="flex flex-col gap-2">
                    {acolytes.map(m => (
                      <AllianceStrip 
                        key={m.uid} 
                        member={m} 
                        viewerWeight={viewerWeight} 
                        viewerUid={viewerUid}
                        isCapped={modminCensus.isCapped}
                        onAction={onAction}
                        isArchitect={isArchitect}
                      />
                    ))}
                  </div>
                  <button 
                    onClick={() => setShowAll(false)}
                    className="text-white/20 hover:text-white uppercase text-[8px] font-black tracking-widest pt-4 transition-colors font-mono"
                  >
                    Minimize acolyte tray
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <footer className="p-4 bg-black border-t border-white/5 flex justify-between items-center text-[8px] text-white/10 uppercase tracking-[0.4em] font-mono shrink-0">
          <span>DECK_SERIAL: {Math.random().toString(36).slice(2, 10).toUpperCase()}</span>
          <span>ALLIANCE_SHIELD_PROTOCOL: ACTIVE</span>
        </footer>
      </div>
    </div>
  );
};
