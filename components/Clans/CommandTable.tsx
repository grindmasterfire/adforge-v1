import React from 'react';
import { SatelliteCrew } from './constants';

interface SigilNode {
  id: string;
  category: 'CREW' | 'OFFICER' | 'SERGEANT' | 'VANGUARD' | 'COUNCIL';
  label: string;
  count: string;
  icon: string;
  isVacant?: boolean;
}

interface CommandTableProps {
  onSigilClick: (category: string, id: string) => void;
  dockedCrews?: SatelliteCrew[];
}

/**
 * CommandTable Component
 * 
 * Purely presentational component rendering the 13-Sigil Alliance Command Table.
 * It has no Firestore listeners because it receives its pre-calculated crew and docking
 * status directly from the parent component as dockedCrews, maintaining a clear division of concerns.
 * Optimized specifically for a fixed mobile-only 2-column layout to prevent visual shifting.
 */
export const CommandTable: React.FC<CommandTableProps> = ({ onSigilClick, dockedCrews = [] }) => {
  // Filter out vacant slots from MOCK_SATELLITES if they are objects with id 'EMPTY'
  const activeCrews = dockedCrews.filter(c => c.id !== 'EMPTY' && c.id !== 'EMPTY2' && c.members > 0);

  /**
   * CREW_SIGILS Array Generation:
   * Maps active docked crews onto the command sigils. 
   * If a slot has no active crew docked, it generates a vacant node ("AWAITING TREATY")
   * to represent unoccupied alliance docks.
   */
  const CREW_SIGILS: SigilNode[] = Array.from({ length: 9 }).map((_, i) => {
    const crew = activeCrews[i];
    if (crew) {
      return {
        id: crew.id,
        category: 'CREW',
        label: crew.name,
        count: `${crew.members} / 50 MEMBERS`,
        icon: '🛰️'
      };
    }
    return {
      id: `VACANT_0${i + 1}`,
      category: 'CREW',
      label: 'AWAITING TREATY',
      count: 'EMPTY DOCK',
      icon: '⚪',
      isVacant: true
    };
  });

  const ELITE_SIGILS: SigilNode[] = [
    { id: 'OFFICER_CHAMBER', category: 'OFFICER', label: 'OFFICER CHAMBER', count: '180 SPOTS', icon: '🛡️' },
    { id: 'VETERAN_REGISTRY', category: 'SERGEANT', label: 'VETERAN REGISTRY', count: 'VETERAN LEADERS', icon: '⚔️' },
    { id: 'ALLIANCE_VANGUARD', category: 'VANGUARD', label: 'ALLIANCE VANGUARD', count: 'VANGUARD KNIGHTS', icon: '🚩' },
    { id: 'ALLIANCE_COUNCIL', category: 'COUNCIL', label: 'ALLIANCE COUNCIL', count: 'HIGH COUNCIL', icon: '👑' }
  ];

  const ALL_SIGILS = [...CREW_SIGILS, ...ELITE_SIGILS];

  const getStyle = (sigil: SigilNode) => {
    if (sigil.isVacant) {
      return 'border-white/10 opacity-10 border-dashed text-white/60 cursor-default';
    }

    switch (sigil.category) {
      case 'CREW': return 'border-[#D32F2F] text-white hover:bg-red-950/20';
      case 'OFFICER': return 'border-[#FF5E00] text-[#FF5E00] shadow-[0_0_20px_rgba(255,94,0,0.2)] hover:bg-orange-950/20';
      case 'SERGEANT': return 'border-[#D32F2F] text-[#D32F2F] animate-[pulse_2s_infinite] hover:animate-none hover:bg-red-950/30';
      case 'VANGUARD': return 'border-[#FFF200] text-[#FFF200] shadow-[0_0_30px_rgba(255,242,0,0.15)] hover:bg-yellow-950/20';
      case 'COUNCIL': return 'border-2 border-[#FFD600] text-[#FFD600] shadow-[0_0_40px_rgba(255,214,0,0.3)] hover:bg-white/5';
      default: return 'border-white/10 text-white/75';
    }
  };

  return (
    <div className="flex flex-col gap-10 font-mono animate-in fade-in duration-700 pb-20">
      
      {/* 
        HEADER ROW LAYOUT:
        Stacked vertically (flex-col items-start gap-2) so that they do not collide at 375px.
        At 375px the combined width of the title and status block exceeds the viewport, causing overlap.
      */}
      <div className="flex flex-col items-start gap-2 px-2 border-l-4 border-[#FFD600]">
        <div className="flex flex-col">
          <h3 className="text-xl font-black text-[#FFD600] uppercase tracking-[0.6em] italic">Federation War Table</h3>
          {/* Copy pass: internal "NODES" identifier replaced with user-facing "Articles" */}
          <span className="text-[8px] text-white/60 uppercase font-black tracking-widest mt-1">
            "Protocol 1.3: 13 Articles of Absolute Jurisdiction"
          </span>
        </div>
        <div className="text-left flex flex-col items-start">
          <span className="text-[9px] text-[#D32F2F] font-black uppercase tracking-widest italic">Grid Status:</span>
          <span className="text-[10px] text-white/75 font-bold uppercase animate-pulse">Command Uplink Stable</span>
        </div>
      </div>

      {/* 
        MOBILE-ONLY GRID OPTIMIZATION:
        Uses a fixed 2-column configuration with no responsive breakpoints.
        Padded with p-4 instead of p-8 to fit beautifully on small viewports.
        Math: 375px - 32px outer padding - 24px gap = 319px / 2 = ~159px per column. 
        At p-4 (32px total), content width is ~127px, sufficient for centered emoji + two lines of text.
      */}
      <div className="grid grid-cols-2 gap-6">
        {ALL_SIGILS.map((sigil) => (
          <button
            key={sigil.id}
            onClick={() => !sigil.isVacant && onSigilClick(sigil.category, sigil.id)}
            disabled={sigil.isVacant}
            className={`group relative bg-[#101014]/60 backdrop-blur-md border rounded-[12px] p-4 flex flex-col items-center justify-center gap-4 transition-all ${sigil.isVacant ? '' : 'hover:scale-105 active:scale-95'} ${getStyle(sigil)}`}
          >
            {/* SIGIL ICON */}
            <div className={`text-5xl transition-transform ${sigil.isVacant ? '' : 'group-hover:scale-110 drop-shadow-2xl'}`}>
              {sigil.icon}
            </div>

            {/* IDENTITY LABELS */}
            <div className="flex flex-col items-center gap-1 text-center">
              <span className={`text-[11px] font-black uppercase tracking-widest ${sigil.isVacant ? '' : 'group-hover:underline underline-offset-4'}`}>
                {sigil.label}
              </span>
              <span className="text-[8px] text-white/75 font-bold uppercase italic tracking-tighter">
                {sigil.count}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* HUMANIZED FOOTER NODE */}
      <div className="p-8 border border-[#D32F2F] bg-black/40 rounded-[12px] shadow-inner text-center flex flex-col gap-3">
        <h5 className="text-[11px] font-black text-[#FFD600] uppercase tracking-[0.5em] italic">
          CLAN COMMAND
        </h5>
        <p className="text-[10px] text-[#FAFAFA] font-mono uppercase leading-loose tracking-[0.1em] opacity-60 max-w-3xl mx-auto">
          "This is the Command Table for our alliance. Click a sigil above to see who is currently docked in each crew or holding rank. We keep this room focused strictly on our alliance drums and council business. If the mod spots are full, check the wall to speak with the leaders."
        </p>
      </div>
    </div>
  );
};
