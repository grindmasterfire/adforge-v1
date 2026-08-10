import React from 'react';
import RoomShell from '../RoomShell';
import { useBrain } from '../../logic/brainfile';
import { ViewState } from '../../types';
import ThreadEngine from '../WorldWall/organisms/ThreadEngine';
import { NAV_ICONS } from '../MainNav/atoms/NavIcons';

/**
 * PERSONAL_WALL - THE SOVEREIGN RECORD
 * Atomic instance of the communication hub filtered to UID history.
 * Protocol: PUBLIC Context enforced for PII Shield integrity.
 */
const PersonalWall: React.FC = () => {
  const { acolyte, setView } = useBrain();
  const BackIcon = NAV_ICONS.WALLETANDPROFILE;

  // Synthetic Board definition for Personal Archive context
  const personalBoard = {
    id: "/PERSONAL/",
    tagline: "Sovereign Signal History",
    sector: "PERSONAL_ARCHIVE",
    entree: "The private forensic record of your transmissions.",
    gate: 'GREEN' as const
  };

  const eternalHash = acolyte ? `#H-${acolyte.uid.slice(0, 8).toUpperCase()}` : '#H-XXXXXXXX';

  return (
    <RoomShell title="PERSONAL WALL">
      <div className="flex flex-col gap-6 animate-in fade-in duration-500 font-mono pb-32 pt-2 px-4"> {/* Mobile-only layout optimization: removed sm:px-0 padding override */}
        
        {/* IDENTITY SHARD (HEADER) */}
        <div className="flex flex-row justify-between items-center bg-[#101014]/60 backdrop-blur-md border border-[#FFD600]/40 p-6 rounded-[12px] shadow-[0_0_40px_rgba(0,0,0,0.5)] gap-6"> {/* Mobile-only layout optimization: forced flex-row/items-center layout without md breakpoints */}
          <div className="flex flex-col gap-1">
            <h2 className="text-3xl font-black text-[#FFD600] uppercase tracking-[0.2em] italic">PERSONAL WALL</h2>
            <div className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-[#FFD600] animate-pulse" />
               <span className="text-[10px] text-white/40 font-bold tracking-widest">{eternalHash}</span>
            </div>
          </div>
          
          <button 
            onClick={() => setView(ViewState.WALLETANDPROFILE)}
            className="bg-[#D32F2F] hover:bg-red-700 text-white px-8 py-4 rounded-[8px] font-black uppercase text-[10px] tracking-widest transition-all shadow-[0_0_30px_rgba(211,47,47,0.3)] active:scale-95 border-b-4 border-red-900 flex items-center gap-4 group"
          >
            <BackIcon className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span>[ RETURN TO PROFILE ]</span>
          </button>
        </div>

        {/* DATA CONDUIT (THREAD ENGINE) */}
        <div className="relative z-10 bg-black/20 rounded-[12px] p-2 border border-white/5 shadow-inner">
          <ThreadEngine 
            board={personalBoard} 
            onBack={() => setView(ViewState.WALLETANDPROFILE)}
            uidFilter={acolyte?.uid}
          />
        </div>

        {/* COMPLIANCE FOOTER */}
        <div className="p-8 border border-white/5 bg-[#101014]/40 rounded-[12px] text-center">
          {/* Copy pass: internal "PUBLIC SIGNALS" identifier replaced with user-facing "public posts" */}
          <p className="text-[9px] text-white/10 uppercase font-black tracking-[0.6em] italic leading-loose">
            "This ledger tracks all public posts from this account.
            PII FILTRATION IS IRREVERSIBLE AND LOGGED FOR 50-YEAR CONTINUITY."
          </p>
        </div>
      </div>

      {/* BACKGROUND RADIANCE OVERLAY */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-1/2 bg-gradient-to-t from-[#D32F2F]/5 to-transparent blur-[120px]" />
      </div>
    </RoomShell>
  );
};

export default PersonalWall;