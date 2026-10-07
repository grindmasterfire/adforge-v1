/**
 * UNIT 18.2: SYNDICATE CREWS ENGINE (MOBILE-ONLY INTEGRATION)
 * Protocol: Flexible full-bleed layouts without desktop constraints.
 * Updated: Removed legacy desktop max-width constraints on the room-level wrapper divs.
 */
import React, { useState, useMemo } from 'react';
import RoomShell from '../RoomShell';
import { useBrain } from '../../logic/brainfile';
import { ZenithHUD, CharterModal } from './CrewHero';
import { VanguardCarousel, ScoredMember } from './VanguardCarousel';
import { MemberStrip } from './MemberStrip';
import CrewEnclave from './CrewEnclave';
import CrewSovereignty from './CrewSovereignty';
import CrewSignal from './CrewSignal'; // Inline comment: Component to handle broad Signal and communications
import CrewForge from './CrewForge'; // Inline comment: Component for starting or forging new crews
import { CrewEmbassy } from './CrewEmbassy'; // Inline comment: Extracted Embassy Mode viewport component to keep under 250-line cap
import { RegistryCrew } from './constants';
import { useCrewRealtimeData } from './crewFirestore';
type WorkstationTab = 'SIGNAL' | 'ENCLAVE' | 'MEMBERS' | 'SOVEREIGNTY';
type EmbassyTab = 'SIGNAL' | 'APPLY';
type RegistryTab = 'BROWSE' | 'START A CREW';

/**
 * CREW_COMMAND - THE GRAND ASSEMBLY
 * Chassis: 6-Pillar Navigation (SIGNAL | ENCLAVE | MEMBERS | RAFFLES | HALL | SOVEREIGNTY)
 * Solder: Applications correctly route to the King's APPLICATION registry.
 */
const Crews: React.FC = () => {
  const { 
    acolyte: rawAcolyte, crew, forgeNewCrew, postSignal, matrixAction, voteDissolution, 
    acceptTransfer, sealDeed, updateBalanceWithReceipt, initiateTransfer, cancelHandshake, applyToCrew
  } = useBrain();
  const [activeTab, setActiveTab] = useState<WorkstationTab>('SIGNAL'); // Inline comment: Current selected tab in the main workstation view
  const [registryTab, setRegistryTab] = useState<RegistryTab>('BROWSE'); // Inline comment: Sub-tab inside the browsable crew list registry
  const [selectedCrewId, setSelectedCrewId] = useState<string | null>(null); // Inline comment: Track active selected crew for external inspection
  const [showCharter, setShowCharter] = useState(false); // Inline comment: Track visual layout charter popup modal state
  const [charterCrewId, setCharterCrewId] = useState<string | null>(null); // Inline comment: Track which browsed crew's charter to show on the Registry/Browse screen
  const [registrySearchQuery, setRegistrySearchQuery] = useState(''); // Inline comment: Search filter state for the registry browse input
  const [rosterSearchQuery, setRosterSearchQuery] = useState(''); // Inline comment: Search filter state for the crew roster input
  const [architectView, setArchitectView] = useState<'WORKSTATION' | 'REGISTRY'>('WORKSTATION'); // Inline comment: State of view for admins/architects
  // Load real-time data from Firestore
  const { membersList, signalsList, registryCrews, isLoadingRegistry } = useCrewRealtimeData(rawAcolyte?.crew_id || null);



  const acolyte = useMemo(() => {
    const isDev = rawAcolyte?.uid === 'DEV_FOUNDER_RECLAIMED' || rawAcolyte?.uid === 'ARCHITECT_UID_SECURE' || rawAcolyte?.role === 'Founder';
    if (rawAcolyte?.isArchitect || isDev) {
      return { ...rawAcolyte, power: 100000, role: 'Founder', isArchitect: true };
    }
    return rawAcolyte;
  }, [rawAcolyte]);
  const isArchitect = !!acolyte?.isArchitect;
  const isInCrew = !!acolyte?.crew_id;
  const isSummoned = acolyte?.summons_expiry ? acolyte.summons_expiry > Date.now() : false;
  const isEmbassyMode = useMemo(() => {
    if (!selectedCrewId) return false;
    return selectedCrewId !== acolyte?.crew_id;
  }, [selectedCrewId, acolyte?.crew_id]);
  const viewerWeight = useMemo(() => {
    if (isArchitect) return 100;
    const me = membersList.find(m => m.uid === acolyte?.uid);
    return me ? me.weight : 10;
  }, [acolyte?.uid, membersList, isArchitect]);
  const currentCrewData = useMemo(() => {
    if (selectedCrewId) return registryCrews.find(c => c.id === selectedCrewId);
    if (isInCrew) return registryCrews.find(c => c.id === acolyte?.crew_id) || (crew as RegistryCrew); // registryCrews has full enriched shape — prefer it; cast is fallback only
    if (isArchitect) return registryCrews[0] || null;
    return null;
  }, [selectedCrewId, isInCrew, acolyte?.crew_id, isArchitect, crew, registryCrews]);
  const isKing = viewerWeight === 100;

  const resetEmbassy = () => { // Inline comment: Action method to clear target and exit embassy overlay
    setSelectedCrewId(null); // Inline comment: Resets selected crew state which triggers registry view
  }; // Inline comment: End of reset embassy function

  if (isEmbassyMode && currentCrewData) { // Inline comment: Mount extracted embassy module to respect under 250-line rule
    return ( // Inline comment: Component rendering response
      <CrewEmbassy // Inline comment: Self-contained external Embassy Mode component
        currentCrewData={currentCrewData} // Inline comment: Pass selected crew metadata
        acolyte={acolyte} // Inline comment: Pass viewer user account details
        signalsList={signalsList} // Inline comment: Pass reactive signals list
        membersList={membersList} // Inline comment: Pass real-time members list
        postSignal={postSignal} // Inline comment: Pass broadcast posting handler
        matrixAction={matrixAction} // Inline comment: Pass central action dispatcher
        applyToCrew={applyToCrew} // Inline comment: Pass application submission function
        onBack={resetEmbassy} // Inline comment: Pass callback trigger for registry retreat
      /> // Inline comment: Close Embassy sub-module layout
    ); // Inline comment: Return complete
  } // Inline comment: End of conditional branch

  const isRegistryView = (!isInCrew && !isArchitect) || (isArchitect && architectView === 'REGISTRY');

  if (isRegistryView) {
    return (
      <RoomShell title="CREWS">
        {/* Mobile-only layout optimization: removed legacy desktop max-width constraint to prevent horizontal clipping */}
        <div className="font-mono text-white flex flex-col h-full w-full space-y-4 pb-4">
          <div className="flex justify-between items-center gap-2">
            <div className="flex border-b border-white/5 bg-black/20 rounded-[8px] overflow-hidden">
              {['BROWSE', 'START A CREW'].map(t => (
                <button 
                  key={t} 
                  onClick={() => setRegistryTab(t as RegistryTab)} 
                  className={`px-4 py-2.5 text-[9px] font-black uppercase tracking-wider transition-all ${registryTab === t ? 'bg-[#FFD700] text-black' : 'text-white/40 hover:text-white'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            {isArchitect && (
              <button 
                onClick={() => setArchitectView('WORKSTATION')} 
                className="bg-[#FFD700] text-black px-3 py-1.5 rounded-[8px] text-[9px] font-black uppercase hover:bg-white shadow-md"
              >
                AUDIT WORKSTATION
              </button>
            )}
          </div>
          {registryTab === 'BROWSE' ? (
            <div className="flex flex-col gap-8">
              <input value={registrySearchQuery} onChange={e => setRegistrySearchQuery(e.target.value)} placeholder="SCAN CREW REGISTRY..." className="bg-black/40 border border-white/10 px-8 h-16 rounded-[12px] text-[#FFD700] font-black uppercase text-sm outline-none focus:border-[#FFD700]" />
              <div className="flex flex-col gap-6">
                {registryCrews.filter(c => c.name.toLowerCase().includes(registrySearchQuery.toLowerCase())).map(c => (
                  <div key={c.id} onClick={() => setSelectedCrewId(c.id)} className="cursor-pointer transition-all hover:scale-[1.01]"><ZenithHUD data={c} onShowCharter={() => setCharterCrewId(c.id)} isEmbassyMode={true} /></div>
                ))}
              </div>
            </div>
          ) : (
            <CrewForge acolyte={acolyte} onForge={async (d) => { await forgeNewCrew(d.name); setRegistryTab('BROWSE'); }} onCancel={() => setRegistryTab('BROWSE')} />
          )}
        </div>
        {charterCrewId && (
          <CharterModal
            manifesto={registryCrews.find(cr => cr.id === charterCrewId)?.manifesto || ''}
            onClose={() => setCharterCrewId(null)}
          />
        )}
      </RoomShell>
    );
  }

  return (
    <RoomShell title="CREWS">
      {/* Mobile-only layout optimization: removed legacy desktop max-width constraint to prevent horizontal clipping */}
      <div className="font-mono text-white flex flex-col h-full w-full space-y-4 pb-12 relative">
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center px-1">
            <span className="text-[9px] text-white/20 uppercase font-black tracking-widest">UNIT WORKSTATION PROTOCOL</span>
            {isArchitect && <button onClick={() => setArchitectView('REGISTRY')} className="text-white/40 hover:text-white uppercase text-[9px] font-black tracking-widest">REGISTRY AUDIT</button>}
          </div>
          {currentCrewData && <ZenithHUD data={currentCrewData} onShowCharter={() => setShowCharter(true)} />}
        </div>

        <div className="flex border-b border-white/5 bg-black/20 rounded-[8px] overflow-hidden">
          {[
            { id: 'SIGNAL', label: 'SIGNAL' },
            // Canon (Bug #8): All active crew members are cleared to view the tactical enclave workstation tab
            { id: 'ENCLAVE', label: 'ENCLAVE', gate: true },
            { id: 'MEMBERS', label: 'MEMBERS' },
            { id: 'SOVEREIGNTY', label: 'SOVEREIGNTY', gate: isArchitect || (isKing && isInCrew) }
          ].filter(t => t.gate !== false).map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as WorkstationTab)} className={`flex-1 py-2.5 text-[8px] font-black uppercase tracking-wider transition-all ${activeTab === t.id ? 'bg-[#FFD700] text-black shadow-md' : 'text-white/40 hover:text-white'}`}>{t.label}</button>
          ))}
        </div>
        <div className="flex-1">
          {activeTab === 'SIGNAL' && (
            <div className="h-[calc(100vh-265px)] min-h-[520px] bg-black/60 border border-white/10 rounded-[8px] flex flex-col p-3 shadow-2xl backdrop-blur-3xl w-full overflow-hidden">
              <CrewSignal 
                signals={signalsList} 
                acolyte={acolyte} 
                members={membersList} 
                isInCrew={isInCrew} 
                // Pass false for the isPrivate argument, keeping only physical isEnclave logic binding active
                onPost={(content, isEnclave) => postSignal(content, false, isEnclave)} 
                onMatrixAction={matrixAction} 
              />
            </div>
          )}
          {activeTab === 'ENCLAVE' && <CrewEnclave viewerUid={acolyte?.uid || ''} viewerWeight={viewerWeight} isSummoned={isSummoned} members={membersList} onMatrixAction={matrixAction} />}
          {activeTab === 'MEMBERS' && (
            <div className="flex flex-col gap-10">
              <VanguardCarousel members={membersList} />
              <div className="bg-[#101014]/90 border border-white/10 rounded-[12px] overflow-hidden shadow-2xl flex flex-col p-8 gap-8 backdrop-blur-2xl">
                 <input value={rosterSearchQuery} onChange={e => setRosterSearchQuery(e.target.value)} placeholder="SCAN ROSTER..." className="bg-black/40 border border-white/10 p-5 rounded-[12px] text-sm font-black uppercase text-[#FFD700] outline-none" />
                 <div className="flex flex-col gap-4">
                  {membersList.filter(m => m.alias.toLowerCase().includes(rosterSearchQuery.toLowerCase())).map(m => (
                    <MemberStrip key={m.uid} member={m} viewerWeight={viewerWeight} viewerUid={acolyte?.uid || ''} isKing={isKing} onMatrixAction={matrixAction} />
                  ))}
                 </div>
              </div>
            </div>
          )}
          {activeTab === 'SOVEREIGNTY' && (
            isLoadingRegistry ? (
              <div className="text-center py-20 text-white/40 uppercase tracking-widest text-[9px] font-mono animate-pulse">
                LOADING UNIT DATA...
              </div>
            ) : !currentCrewData ? (
              <div className="flex flex-col items-center justify-center py-10 bg-black/40 border border-white/10 rounded-[8px] shadow-lg animate-in fade-in zoom-in-95 duration-500 font-mono">
                <div className="text-3xl mb-3 opacity-60">🚩</div>
                <h3 className="text-xs font-black text-white/80 uppercase tracking-widest mb-1.5 text-center px-4">NO CREW DATA AVAILABLE</h3>
                <p className="text-white/30 text-[8px] uppercase tracking-wider text-center max-w-xs px-6 leading-normal">
                  THIS ACCOUNT IS NOT CURRENTLY ATTACHED TO AN ACTIVE CREW. SOVEREIGNTY CONTROLS REQUIRE AN ACTIVE UNIT.
                </p>
              </div>
            ) : (
              <CrewSovereignty 
                viewerWeight={viewerWeight} 
                viewerUid={acolyte?.uid || ''} 
                crew={currentCrewData} 
                members={membersList} 
                isArchitect={isArchitect} 
                onInitiateHandshake={initiateTransfer} 
                onSealDeed={sealDeed} 
                onCancelHandshake={cancelHandshake} 
                onInitiateDissolution={() => voteDissolution(true)} 
                onAbortDissolution={() => voteDissolution(false)} 
                postSignal={postSignal} 
              />
            )
          )}
        </div>
        {showCharter && currentCrewData && <CharterModal manifesto={currentCrewData.manifesto} onClose={() => setShowCharter(false)} />}
      </div>
    </RoomShell>
  );
};

export default Crews;
