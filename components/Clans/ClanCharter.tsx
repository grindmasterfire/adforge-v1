import React from 'react';

interface ClanCharterProps {
  onClose: () => void;
}

const CHARTER_PANELS = [
  {
    id: "PANEL I",
    title: "WHAT A CLAN IS",
    content: "A Clan is a federation of 4 to 9 Crews — up to 450 members under one banner. The sole benefit of clan membership is access to a private raffle pool mirroring the public hall, exclusive to federation members only. No multiplier. No special rank. Just better odds because you are competing against 450 people instead of the entire platform."
  },
  {
    id: "PANEL II",
    title: "THE RAFFLE POOL",
    content: "Every tier from the public raffle hall runs privately inside the federation — Daily Capped, Daily Uncapped, 7-Day, and 21-Day Mega. On top of that, two clan-exclusive drums run for all members: the Commoner Alliance Drum, open to every docked member regardless of rank, and the Royalty Alliance Drum, open to royalty only — Bannermen, Knights, Mods, Admins, Sergeants and Kings — with tickets and stakes up to 10,000 coins (every other drum is 1–1,000). All drums follow the Equal Dignity Law — a Day-1 Acolyte's ticket carries the same mathematical weight as a veteran King's."
  },
  {
    id: "PANEL III",
    title: "JOINING THE FEDERATION",
    content: "A Crew cannot walk in unannounced. When a lone Crew King requests a treaty, every docked King in the alliance votes. More than half must say yes before the Crew docks. Clans can set whatever additional entry requirements they want on top of that — the Council decides who earns a seat."
  },
  {
    id: "PANEL IV",
    title: "STAYING ALIVE",
    content: "A Clan becomes a full partnership once 4 Crews have docked. If it later drops below 4, a 168-hour countdown starts. Dock a 4th Crew before it hits zero, or Gembot severs the federation. Tickets are never lost: every ticket belongs to the member who bought it and rides out to its scheduled draw, even after the Clan is gone."
  },
  {
    id: "PANEL V",
    title: "DISSOLUTION",
    content: "Dissolving a Clan takes every docked King voting YES — one NO keeps the federation alive. Any King may also take their own Crew out at any time, no vote needed. Tickets in Clan drums stay with their owners and still draw on schedule. The Clan name and sigil return to the available registry."
  },
  {
    id: "PANEL VI",
    title: "THE DEED",
    content: "The Alliance Deed can only transfer to a King already docked inside the federation, in three steps: the holder offers, the King accepts, the holder seals. It cannot be sold or passed to an outsider. You earn your way to the Deed — you do not buy it."
  }
];

/**
 * ClanCharter Component
 * 
 * Serves as "The Alliance Bible" of the federation.
 * Presents a 6-panel constitutional ledger compiling Statutes I-VI of the federation.
 */
export const ClanCharter: React.FC<ClanCharterProps> = ({ onClose }) => {
  // Breakpoint removed — mobile-only at 375px, no responsive variants
  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-3xl cursor-pointer" 
        onClick={onClose}
      />

      <div className="relative w-full max-w-5xl bg-[#21222C] border-2 border-[#FFD600] rounded-[12px] shadow-[0_0_120px_rgba(255,214,0,0.2)] flex flex-col h-[90vh] overflow-hidden animate-in slide-in-from-bottom-8 duration-500 font-mono">
        
        {/* VAULT HEADER */}
        <header className="p-8 border-b border-white/5 flex justify-between items-center bg-black/40 shrink-0">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-black text-[#FFD600] tracking-[0.5em] italic leading-none">
              Sovereign Manga Charter
            </h2>
            <span className="text-[10px] text-white/60 uppercase font-black tracking-widest mt-2">
              "The Alliance Bible // Constitutional Charter"
            </span>
          </div>
        </header>

        {/* MANGA PANEL STREAM */}
        <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-4">
          {CHARTER_PANELS.map((panel) => (
            <div key={panel.id} className="border-b border-white/5 py-4 flex flex-col gap-2">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-[#FFD600]">
                {panel.id} — {panel.title}
              </h3>
              <p className="text-[11px] text-white/70 leading-relaxed">
                {panel.content}
              </p>
            </div>
          ))}

          {/* SEAL VAULT CONTROL */}
          <div className="pt-6 pb-4">
            <button 
              onClick={onClose}
              className="w-full text-[#D32F2F] font-black uppercase text-[11px] tracking-[0.4em] hover:text-white transition-all border border-[#D32F2F]/30 py-4 rounded-[6px] bg-red-950/20 active:scale-95 shadow-lg cursor-pointer"
            >
              Seal Vault
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
