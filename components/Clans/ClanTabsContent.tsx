import React from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
// Clan governance Cloud Function callers — all mutations route server-side
import ClanSignal from './ClanSignal';
import ClanEnclave from './ClanEnclave';
import { ClanMembers } from './ClanMembers';
import ClanRaffles from './ClanRaffles';
import { ClanInventory } from './ClanInventory';
import { ClanSovereignty } from './ClanSovereignty';
import { ClanRegistrySection } from './ClanRegistrySection';
import ClanHall from './ClanHall';
import { ClanVitals, SatelliteCrew } from './constants';
import { useBrain } from '../../logic/brainfile';

type ClanViewTab = 'SIGNAL' | 'ENCLAVE' | 'MEMBERS' | 'RAFFLES' | 'HALL' | 'SOVEREIGNTY' | 'REGISTRY';
type RegistryMode = 'BROWSE' | 'FORGE';

interface ClanTabsContentProps {
  activeTab: ClanViewTab;
  isInClan: boolean;
  isArchitect: boolean;
  isSummoned: boolean;
  viewerWeight: number;
  viewerUid: string;
  satellites: SatelliteCrew[];
  currentVitals: ClanVitals;
  registryMode: RegistryMode;
  setRegistryMode: (mode: RegistryMode) => void;
  handleSelectClan: (id: string) => void;
  setSelectedSigil: (sigil: { category: string; id: string } | null) => void;
  onJoinRaffle: any;
}

/**
 * ClanTabsContent - Splitted tab portal viewports for Atomic conformance
 * Maintains precise visual layout with clean responsive structures.
 */
export const ClanTabsContent: React.FC<ClanTabsContentProps> = ({
  activeTab,
  isInClan,
  isArchitect,
  isSummoned,
  viewerWeight,
  viewerUid,
  satellites,
  currentVitals,
  registryMode,
  setRegistryMode,
  handleSelectClan,
  setSelectedSigil,
  onJoinRaffle
}) => {
  const { matrixAction } = useBrain();

  return (
    <div 
      className="p-6 flex flex-col gap-8 animate-in fade-in duration-500 pb-6" 
      id="clans-sub-deck"
    >
      {activeTab === 'SIGNAL' && (
        <div className="flex flex-col h-[500px] w-full" id="clans-signal-deck">
          {/* 
            375px Viewport & Fluid Layout Engineering:
            - Fixed heights (such as h-[750px]) on sub-decks violate aspect-ratio boxes and risk clipping content.
            - Replacing with flexible box context ('flex flex-col flex-1 min-h-0') ensures layout scales fluidly.
            - Removed redundant room title headers as the tab bar uniquely identifies the workstation.
            - Added 'h-full w-full' to guarantee full height transmission to the internal stream.
          */}
          <div className="flex flex-col flex-1 min-h-0 h-full w-full bg-black/60 border border-white/10 rounded-[12px] overflow-hidden shadow-2xl backdrop-blur-3xl">
            <ClanSignal isMember={isInClan || isArchitect} isSummoned={isSummoned} clanId={currentVitals.id} />
          </div>
        </div>
      )}
      
      {activeTab === 'ENCLAVE' && (
        <div className="flex flex-col gap-6" id="clans-enclave-deck">
          <div className="flex items-center gap-3 border-l-4 border-[#D32F2F] px-4">
             <h2 className="text-xl font-black text-[#D32F2F] uppercase tracking-[0.2em] font-mono">Command Enclave</h2>
          </div>
          <ClanEnclave 
            viewerWeight={viewerWeight} 
            viewerUid={viewerUid} 
            isSummoned={isSummoned} 
            clanId={currentVitals.id}
          />
        </div>
      )}
      
      {activeTab === 'MEMBERS' && (
        <ClanMembers 
          viewerUid={viewerUid} 
          viewerWeight={viewerWeight} 
          isArchitect={isArchitect} 
          onAction={matrixAction}
          clanId={currentVitals.id}
        />
      )}
      
      {activeTab === 'RAFFLES' && (
        <ClanRaffles 
          viewerWeight={viewerWeight} 
          onJoinRaffle={onJoinRaffle} 
        />
      )}
      
      {activeTab === 'HALL' && (
        <div className="flex flex-col gap-12" id="clans-hall-deck">
          <ClanHall 
            clan={{...currentVitals, crews_count: satellites.filter(s => s.id && !s.id.startsWith('EMPTY')).length}} 
            viewerWeight={viewerWeight} 
            onJoinRaffle={onJoinRaffle} 
          />
          <ClanInventory />
        </div>
      )}
      
      {activeTab === 'SOVEREIGNTY' && (
        <ClanSovereignty
          clan={{...currentVitals, crews_count: satellites.filter(s => s.id && !s.id.startsWith('EMPTY')).length}}
          viewerWeight={viewerWeight}
          satellites={satellites}
          onTreatyVote={(id, accept) => console.log('VOTE:', id, accept)}
          onRoleUpdate={async (targetUid: string, newRole: string) => {
            // clanBestowRank — server verifies caller clan_id and rank before write
            const fn = httpsCallable(getFunctions(), 'clanBestowRank');
            await fn({ clanId: currentVitals.id, targetUid, newRole });
          }}
          onBootMember={async (targetUid: string) => {
            // clanBootMember — server verifies caller clan_id and rank before severs membership
            const fn = httpsCallable(getFunctions(), 'clanBootMember');
            await fn({ clanId: currentVitals.id, targetUid });
          }}
          onMuteMember={async (targetUid: string) => {
            // clanMuteMember — server enforces 30-minute enclave silence
            const fn = httpsCallable(getFunctions(), 'clanMuteMember');
            await fn({ clanId: currentVitals.id, targetUid });
          }}
          onExecuteSeal={async () => {
            // clanExecuteSeal — Founder-only, server verifies PENDING status before sealing
            const fn = httpsCallable(getFunctions(), 'clanExecuteSeal');
            await fn({ clanId: currentVitals.id });
          }}
          onInitiateDissolution={async () => {
            // clanInitiateDissolution — Founder-only irreversible action
            const fn = httpsCallable(getFunctions(), 'clanInitiateDissolution');
            await fn({ clanId: currentVitals.id });
          }}
        />
      )}
      
      {activeTab === 'REGISTRY' && isArchitect && (
        <div className="flex flex-col gap-8" id="clans-registry-deck">
          <ClanRegistrySection 
            registryMode={registryMode}
            setRegistryMode={setRegistryMode}
            handleSelectClan={handleSelectClan}
            viewerWeight={viewerWeight}
            btnBrowseId="btn-arch-browse"
            btnForgeId="btn-arch-forge"
          />
        </div>
      )}
    </div>
  );
};
