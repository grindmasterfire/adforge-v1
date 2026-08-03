import React, { useState, useMemo, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { handleClanJoinRaffle, generateAllianceMembers } from './clanRaffleActions';
import { ClanHero } from './ClanHero';
import { ClanNavBar } from './ClanNavBar';
import { ClanRegistrySection } from './ClanRegistrySection';
import { RosterOverlay } from './RosterOverlay';
import { ClanCharter } from './ClanCharter';
import { ClanEmbassy } from './ClanEmbassy';
import { ClanTabsContent } from './ClanTabsContent';
import { ClanVitals, SatelliteCrew, ClanMember } from './constants';
import { doc, collection, query, where, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

type ClanViewTab = 'SIGNAL' | 'ENCLAVE' | 'MEMBERS' | 'RAFFLES' | 'HALL' | 'SOVEREIGNTY' | 'REGISTRY';
type RegistryMode = 'BROWSE' | 'FORGE';

/**
 * CLAN_BRIDGE - THE ALLIANCE ROUTER
 * Updated: STRIKE 11.14 (THE NORMIE GATEWAY)
 * Split-out Embassy View and Tab renderers into separate files for strict atomic compliance (under 250 lines).
 */
export const ClanBridge: React.FC = () => {
  const { acolyte, matrixAction } = useBrain();
  const [activeTab, setActiveTab] = useState<ClanViewTab>('REGISTRY');
  const [registryMode, setRegistryMode] = useState<RegistryMode>('BROWSE');
  const [selectedClanId, setSelectedClanId] = useState<string | null>(null);
  const [showCharter, setShowCharter] = useState(false);
  const [selectedSigil, setSelectedSigil] = useState<{ category: string; id: string } | null>(null);

  // Real-time Clan State
  const [clanVitals, setClanVitals] = useState<ClanVitals | null>(null);
  const [satellites, setSatellites] = useState<SatelliteCrew[]>([]);
  const [vitalsLoading, setVitalsLoading] = useState<boolean>(true);

  // Authenticated flags for privilege evaluation
  const isArchitect = !!acolyte?.isArchitect;
  const isInClan = !!acolyte?.clan_id;
  const isSummoned = !!acolyte?.summons_expiry && acolyte.summons_expiry > Date.now();

  // Real-time listeners for active Clan doc and Satellite Crews
  useEffect(() => {
    console.log('[CLAN_BRIDGE] useEffect fired, clan_id:', acolyte?.clan_id);
    if (!acolyte?.clan_id) {
      setClanVitals(null);
      setSatellites([]);
      setVitalsLoading(false);
      return;
    }

    setVitalsLoading(true);

    const clanRef = doc(db, 'clans', acolyte.clan_id);
    const unsubClan = onSnapshot(clanRef, (docSnap) => {
      console.log('[CLAN_BRIDGE] clan snapshot received:', docSnap.exists(), docSnap.data());
      if (docSnap.exists()) {
        const data = docSnap.data();
        setClanVitals({
          id: docSnap.id,
          name: data.name || 'UNKNOWN_CLAN',
          sigil: data.sigil || '🌐',
          power: typeof data.power === 'number' ? data.power : 0,
          activeCrews: typeof data.activeCrews === 'number' ? data.activeCrews : 0,
          vanguardStrength: typeof data.vanguardStrength === 'number' ? data.vanguardStrength : 0,
          status: (data.status as any) || 'ACTIVE'
        });
      } else {
        setClanVitals(null);
      }
    }, (error) => {
      console.log('[CLAN_BRIDGE] clan snapshot ERROR:', error);
      handleFirestoreError(error, OperationType.GET, `clans/${acolyte.clan_id}`);
    });

    const crewsQuery = query(
      collection(db, 'crews'),
      where('clan_id', '==', acolyte.clan_id),
      where('status', '==', 'ACTIVE')
    );

    const unsubCrews = onSnapshot(crewsQuery, (snapshot) => {
      console.log('[CLAN_BRIDGE] members snapshot received, count:', snapshot.docs.length);
      const loaded: SatelliteCrew[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: data.name || 'UNKNOWN_CREW',
          power: typeof data.total_power === 'number' ? data.total_power : (typeof data.power === 'number' ? data.power : 0),
          members: typeof data.members_count === 'number' ? data.members_count : 0
        };
      });

      // Padding to satisfy federation algebra (9 crews max)
      const padded = [...loaded];
      while (padded.length < 9) {
        padded.push({
          id: `EMPTY-${padded.length}`,
          name: 'VACANT SLOT',
          power: 0,
          members: 0
        });
      }
      setSatellites(padded);
      setVitalsLoading(false);
    }, (error) => {
      console.log('[CLAN_BRIDGE] members ERROR:', error);
      handleFirestoreError(error, OperationType.GET, 'crews');
    });

    return () => {
      unsubClan();
      unsubCrews();
    };
  }, [acolyte?.clan_id]);

  const defaultClanVitals = useMemo<ClanVitals>(() => ({
    id: acolyte?.clan_id || 'UNKNOWN',
    name: 'UNALIGNED SECTOR',
    sigil: '🛡️',
    power: 0,
    activeCrews: 0,
    vanguardStrength: 0,
    status: 'ACTIVE'
  }), [acolyte?.clan_id]);

  const currentVitals = clanVitals || defaultClanVitals;

  // Compute viewer security authorization weights
  const viewerWeight = useMemo(() => {
    if (!acolyte) return 0;
    if (acolyte.role === 'Founder' || isArchitect) return 100;
    if (acolyte.role === 'Sergeant') return 90;
    if (acolyte.role === 'Admin') return 80;
    if (acolyte.role === 'Mod') return 70;
    if (acolyte.isBannerman) return 50; 
    return 10;
  }, [acolyte, isArchitect]);

  // Sync routing state on status shift
  useEffect(() => {
    if (!isInClan && !isArchitect && activeTab !== 'REGISTRY') {
      setActiveTab('REGISTRY'); 
    }
  }, [isInClan, isArchitect, activeTab]);

  const handleTabChange = (tab: ClanViewTab) => {
    if (!isInClan && tab !== 'REGISTRY' && !isArchitect) return;
    setActiveTab(tab);
    setSelectedClanId(null); 
  };

  const handleSelectClan = (id: string) => {
    setSelectedClanId(id);
  };

  const allianceMembers: ClanMember[] = useMemo(() => generateAllianceMembers(), []);

  const handleClanAction = async (targetUid: string, action: string, payload?: any) => {
    await matrixAction(targetUid, action, payload);
  };

  if (!acolyte) return null;

  if (selectedClanId) {
    return <ClanEmbassy selectedClanId={selectedClanId} onClose={() => setSelectedClanId(null)} />;
  }

  if (!isInClan && !isArchitect) {
    return (
      <div className="flex flex-col w-full font-mono relative space-y-8 animate-in fade-in duration-500 pb-6" id="normie-browser-onboarding">
        <ClanRegistrySection 
          registryMode={registryMode}
          setRegistryMode={setRegistryMode}
          handleSelectClan={handleSelectClan}
          viewerWeight={viewerWeight}
        />
        {showCharter && <ClanCharter onClose={() => setShowCharter(false)} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full font-mono relative space-y-8 animate-in fade-in duration-500 pb-6" id="clans-viewport-wrapper">
      {activeTab === 'REGISTRY' && (
        <div className="rounded-[12px] overflow-hidden" id="clan-hud-banner">
          <ClanHero vitals={currentVitals} satellites={satellites} clanId={acolyte.clan_id || ''} />
        </div>
      )}

      <div className="flex flex-col flex-1 min-h-0 w-full relative" id="clan-dashboard-body">
        <ClanNavBar 
          activeTab={activeTab} 
          onTabChange={handleTabChange} 
          viewerWeight={viewerWeight} 
          isArchitect={isArchitect} 
          onShowCharter={() => setShowCharter(true)}
        />
        
        <ClanTabsContent
          activeTab={activeTab}
          isInClan={isInClan}
          isArchitect={isArchitect}
          isSummoned={isSummoned}
          viewerWeight={viewerWeight}
          viewerUid={acolyte.uid}
          satellites={satellites}
          currentVitals={currentVitals}
          registryMode={registryMode}
          setRegistryMode={setRegistryMode}
          handleSelectClan={handleSelectClan}
          setSelectedSigil={setSelectedSigil}
          onJoinRaffle={handleClanJoinRaffle}
        />
      </div>

      {selectedSigil && (
        <RosterOverlay 
          sigil={selectedSigil} 
          onClose={() => setSelectedSigil(null)} 
          members={allianceMembers} 
          viewerWeight={viewerWeight} 
          viewerUid={acolyte.uid} 
          onAction={handleClanAction} 
          isArchitect={isArchitect} 
          id="clans-roster-overlay"
        />
      )}

      {showCharter && <ClanCharter onClose={() => setShowCharter(false)} />}
    </div>
  );
};
