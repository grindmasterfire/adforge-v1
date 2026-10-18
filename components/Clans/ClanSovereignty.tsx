import React, { useState } from 'react';
import { ClanData, SatelliteCrew } from './constants';
import { ClanApplicationVoter } from './ClanApplicationVoter';
import { useBrain } from '../../logic/brainfile';
import { useClanSovereignty } from './useClanSovereignty';
import { IntegrityCountdown } from './IntegrityCountdown';
import { ClanDeedPanel } from './ClanDeedPanel';
import { ClanDissolutionPanel } from './ClanDissolutionPanel';

interface ClanSovereigntyProps {
  clan: ClanData;
  viewerWeight: number;
  onTreatyVote: (treatyId: string, accept: boolean) => void;
  satellites: SatelliteCrew[];
  onRoleUpdate?: (targetUid: string, newRole: string) => void;
  onBootMember?: (targetUid: string) => void;
  onMuteMember?: (targetUid: string) => void;
}

type SovereigntyTab = 'COVENANT' | 'DEED' | 'DISSOLUTION';

/**
 * ClanSovereignty Component
 * -------------------------
 * Federation credentials and authority, all from live server state
 * (useClanSovereignty): covenant, the Alliance Deed handshake, and the
 * unanimous dissolution ballot. Styled for mobile at 375px.
 */
export const ClanSovereignty: React.FC<ClanSovereigntyProps> = ({ clan }) => {
  const { acolyte } = useBrain();
  const viewerUid = acolyte?.uid || '';
  const sov = useClanSovereignty(clan.id);
  const [activeTab, setActiveTab] = useState<SovereigntyTab>('COVENANT');
  const councilHash = clan.id.split('-').pop();

  const tabs = [
    { id: 'COVENANT', label: 'COVENANT' },
    { id: 'DEED', label: 'DEED' },
    { id: 'DISSOLUTION', label: 'DISSOLUTION' }
  ] as const;

  return (
    <div className="flex flex-col gap-4 font-mono h-full w-full min-h-0 animate-in fade-in duration-500 relative" id="sovereignty-viewport">
      <IntegrityCountdown warningAt={sov.integrityWarningAt} />
      {/* COMPACT PILL-STYLE TAB NAVIGATION */}
      <div className="flex border border-white/5 bg-black/20 rounded-[8px] overflow-hidden w-full shrink-0" id="sovereignty-tab-nav">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 py-2.5 text-[8px] font-black uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === t.id ? 'bg-[#FFD600] text-black shadow-md font-black' : 'text-white/75 hover:text-white bg-transparent'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ACTIVE SCREEN CONTAINER */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar w-full flex flex-col gap-3" id="sovereignty-tab-content">
        {/* TAB 1: COVENANT */}
        {activeTab === 'COVENANT' && (
          <div className="flex flex-col gap-3 w-full animate-in fade-in duration-300">
            <h4 className="text-[10px] font-black text-white/65 uppercase tracking-[0.5em] px-1 italic">Validated Federation Covenant</h4>
            <div className="bg-[#101014]/60 backdrop-blur-xl border-2 border-[#FFD700]/30 p-5 rounded-[12px] relative overflow-hidden shadow-[0_0_80px_rgba(255,215,0,0.1)] w-full">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[180px] opacity-[0.03] pointer-events-none select-none">{clan.sigil}</div>
              <div className="relative z-10 flex flex-col gap-5">
                <div className="flex flex-col gap-3 border-b border-white/5 pb-4">
                  <div className="flex flex-col">
                    <h3 className="text-lg font-black text-[#FFD700] uppercase tracking-tighter">Covenant of Alliance</h3>
                    <span className="text-[8px] text-white/75 uppercase font-black tracking-widest mt-1">Federation Serial: {clan.id}</span>
                  </div>
                  <div className={`px-3 py-1.5 rounded-[4px] font-black text-[9px] uppercase text-center w-full ${sov.integrityWarningAt ? 'bg-[#D32F2F] text-white' : 'bg-[#FFD700] text-black'}`}>{sov.integrityWarningAt ? 'Integrity warning: below 4 crews' : 'High Sovereignty: Secure'}</div>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-white/65 uppercase font-black tracking-widest">Origin Forge</span>
                    <span className="text-[11px] font-black text-white">{sov.createdAtMs ? new Date(sov.createdAtMs).toISOString().slice(0, 10) : '—'}</span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-white/65 uppercase font-black tracking-widest">Validation Hash</span>
                    <span className="text-[11px] font-black text-[#FFD700]">#{councilHash}</span>
                  </div>
                </div>
                <div className="bg-black/40 p-4 border border-white/5 rounded-[8px] text-center">
                  <p className="text-[9px] text-white/80 leading-relaxed uppercase italic">
                    "This covenant recognizes the collective production of the {clan.name} federation. Satellite units are docked via treaty. Seeding rights are governed by the High Council."
                  </p>
                </div>
                <div className="pt-2 border-t border-white/5">
                  <ClanApplicationVoter clanId={clan.id} />
                </div>
                <div className="flex justify-between items-center text-[7px] text-white/15 uppercase tracking-[0.2em] font-black italic">
                  <span>AdForge Federation Audit V1.3</span>
                  <span>Identity Soldered</span>
                </div>
              </div>
            </div>

            {/* GEMBOT EXPLAINER CARD: Slate Grey (#21222C) surface, Radiant White (#FAFAFA) body text */}
            <div className="bg-[#21222C] border border-white/10 p-4 rounded-[12px] shadow-lg flex flex-col gap-2">
              <h5 className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest">What This Covenant Means</h5>
              <p className="text-[10px] text-[#FAFAFA] leading-relaxed">
                This charter is the only proof a federation exists. It doesn't grant power or multipliers — inside a clan everything runs at 1.00x. The origin forge date and validation hash are permanent. A clan becomes a full partnership once 4 Crews have docked. If it later drops below 4, a 168-hour countdown starts; dock a 4th Crew in time or Gembot severs the alliance. Tickets in clan drums are never lost — they belong to the member who bought them.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'DEED' && <ClanDeedPanel clanId={clan.id} viewerUid={viewerUid} sov={sov} />}
        {activeTab === 'DISSOLUTION' && <ClanDissolutionPanel clanId={clan.id} viewerUid={viewerUid} sov={sov} />}
      </div>
    </div>
  );
};
