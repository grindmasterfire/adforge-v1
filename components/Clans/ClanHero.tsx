import React, { useState } from 'react';
import { ClanVitals, SatelliteCrew, FEDERATION_ALGEBRA } from './constants';
import { CrewIntelPanel } from './CrewIntelPanel';

interface ClanHeroProps {
  vitals: ClanVitals;
  satellites: SatelliteCrew[];
  clanId: string;
  // Opens the top-level RosterOverlay's COUNCIL deck (see ClanBridge.tsx) —
  // previously nothing ever called setSelectedSigil, so the overlay could
  // never open. Optional so ClanHero still renders fine without a handler.
  onOpenCouncil?: () => void;
}

/**
 * CLAN_HERO - THE ALLIANCE SIGIL (REFACTORED)
 * Centralizes alliance activity and constituent crew orbits using horizontal strips and rosters.
 * Optimized for mobile-first 375px screens with zero bracket or snake_case noise.
 */
export const ClanHero: React.FC<ClanHeroProps> = ({ vitals, satellites, clanId, onOpenCouncil }) => {
  // Setup selectedCrewId to monitor the active tap focus
  const [selectedCrewId, setSelectedCrewId] = useState<string | null>(null);

  // Retrieve the selected satellite crew data matching selectedCrewId
  const selectedCrewData = satellites.find(s => s.id === selectedCrewId);

  return (
    <div className="bg-[#101014]/60 backdrop-blur-3xl border border-[#D32F2F] rounded-[12px] pt-8 pb-4 px-4 flex flex-col gap-6 font-mono shadow-2xl relative overflow-hidden" id="clan-hero-container">
      
      {/* CENTRAL SIGIL — tapping opens the alliance's Council roster deck */}
      <div
        onClick={onOpenCouncil}
        className="z-20 w-24 h-24 bg-black border-2 border-[#FFD600] rounded-[12px] flex items-center justify-center shadow-[0_0_50px_rgba(255,214,0,0.2)] animate-pulse group cursor-pointer relative mx-auto"
        id="central-alliance-sigil"
      >
        <span className="text-4xl group-hover:scale-110 transition-transform">{vitals.sigil}</span>
        <div className="absolute top-0 -translate-y-1/2 text-[8px] font-black text-[#FFD600] uppercase tracking-[0.2em] bg-black px-2 border border-[#FFD600]/20 whitespace-nowrap">
          CLAN CORE
        </div>
      </div>

      {/* HORIZONTAL SCROLLABLE CREW STRIP */}
      <div className="flex flex-col gap-2" id="crew-strip-section">
        <span className="text-[10px] text-white/65 uppercase font-black tracking-[0.2em] italic mb-1">Constituent Satellites</span>
        <div className="overflow-x-auto no-scrollbar flex flex-row gap-3 pb-2 w-full" id="crew-horizontal-strip">
          {satellites.map((crew, idx) => {
            const isActive = crew.members > 0;
            const isSelected = selectedCrewId === crew.id;

            return (
              <div
                key={crew.id || idx}
                onClick={() => {
                  // Vacant slots are not tappable (onClick only fires if members > 0)
                  if (isActive) {
                    setSelectedCrewId(isSelected ? null : crew.id);
                  }
                }}
                className={`w-24 h-16 rounded-[8px] flex flex-col items-center justify-center gap-1 p-2 flex-shrink-0 transition-all ${
                  isActive
                    ? `bg-[#16161E]/90 border border-[#FF5E00] cursor-pointer hover:bg-black/60 ${
                        isSelected ? 'ring-2 ring-[#FFD600] border-[#FFD600]' : ''
                      }`
                    : 'border border-dashed border-white/10 opacity-30 cursor-not-allowed'
                }`}
                id={`crew-card-${crew.id}`}
              >
                {isActive ? (
                  <>
                    <span className="text-[9px] font-black text-white uppercase truncate w-full text-center">
                      {crew.name.replace(/_/g, ' ')}
                    </span>
                    {/* Copy pass: internal "NODES" identifier replaced with user-facing "Members" */}
                    <span className="text-[10px] font-black text-[#FF5E00]">
                      {crew.members} Members
                    </span>
                  </>
                ) : (
                  <span className="text-[9px] text-white/60 font-bold uppercase tracking-wider">
                    VACANT
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* CONDITIONAL CREW INTEL PANEL */}
      {selectedCrewId && selectedCrewData && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300" id="crew-intel-wrapper">
          <CrewIntelPanel
            selectedCrewId={selectedCrewId}
            clanId={clanId || vitals.id}
            crewData={selectedCrewData}
          />
        </div>
      )}

      {/* VITALS PANEL */}
      <div className="flex-1 flex flex-col justify-center gap-6 min-w-0" id="clan-hero-vitals">
        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="text-[10px] text-white/60 uppercase font-black tracking-[0.4em]">Unit Identity</span>
          <h2 className="text-2xl font-black text-[#FFD600] uppercase tracking-tight break-words leading-tight italic">{vitals.name.replace(/_/g, ' ')}</h2>
          <span className="text-[8px] text-white/75 font-mono tracking-widest break-all whitespace-normal block">{vitals.id.replace(/_/g, ' ')}</span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-col border-l-2 border-[#FFD600] pl-4">
            <span className="text-[9px] text-white/65 uppercase font-black tracking-widest mb-1 italic">Active Crews</span>
            <span className="text-lg font-black text-[#FFD600] tracking-tight">{vitals.activeCrews} / {FEDERATION_ALGEBRA.MAX_CREWS}</span>
          </div>
          <div className="flex flex-col border-l-2 border-[#FAFAFA] pl-4">
            <span className="text-[9px] text-white/65 uppercase font-black tracking-widest mb-1 italic">Vanguard Strength</span>
            <span className="text-lg font-black text-[#FAFAFA] tracking-tight">{vitals.vanguardStrength} SOULS</span>
          </div>
        </div>
      </div>
    </div>
  );
};