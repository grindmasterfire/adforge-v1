import React, { useState, useEffect } from 'react';
import EnclaveChat from './EnclaveChat';
import EnclaveBoard from './EnclaveBoard';
import { ClanApplicationVoter } from './ClanApplicationVoter';
import { ClanMember } from './constants';
import { useBrain } from '../../logic/brainfile';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { collection, query, onSnapshot, where } from '@firebase/firestore';
import { getRoleWeight } from '../../logic/physics';

interface ClanEnclaveProps {
  viewerUid: string;
  viewerWeight: number;
  isSummoned: boolean;
  clanId: string;
}

/**
 * CLAN_ENCLAVE_NODE (ALLIANCE COMMAND ORCHESTRATOR)
 * 
 * Physically gated leadership command deck mirrored from CrewEnclave.tsx.
 * Provides high-speed reactive routing for the Alliance command staff.
 * Gated to viewerWeight >= 70 (Officers) OR isSummoned guests.
 * 
 * Sub-tabbed responsive 375px interface:
 * 1. OFFICER CHAT - High-speed, real-time secure messaging hub.
 * 2. STRATEGY BOARD - Tactical discussion threads, raid plans, and intelligence ledgers.
 * 3. RECRUIT PIPELINE - Pending applicant treaties with voting ballot interfaces.
 */
const ClanEnclave: React.FC<ClanEnclaveProps> = ({ 
  viewerUid, 
  viewerWeight, 
  isSummoned, 
  clanId 
}) => {
  // HOOK STATE 1: Custom hook accessing global session context of the signed-in user (acolyte).
  const { acolyte, matrixAction } = useBrain();

  // HOOK STATE 2: Active viewport tab selector state supporting the three tactical sub-panes.
  const [activeSubTab, setActiveSubTab] = useState<'CHAT' | 'BOARD' | 'RECRUITS'>('CHAT');

  // HOOK STATE 3: Local array tracking pending alliance treaties (applications) for pulsing badges.
  const [applications, setApplications] = useState<any[]>([]);

  // HOOK STATE 4: Loading flag tracking the status of application synchronization.
  const [loadingApps, setLoadingApps] = useState(true);

  // HOOK STATE 5: Active roster list populated via real-time users collection queries.
  const [members, setMembers] = useState<ClanMember[]>([]);

  // FIRESTORE LISTENER SUBSCRIPTION 1:
  // Establishes a real-time reactive feed on user accounts affiliated with this Clan ID.
  // Translates Raw user data into typed ClanMember records to feed the dynamic EnclaveChat roster drawer.
  useEffect(() => {
    if (!clanId) {
      setMembers([]);
      return;
    }

    const q = query(
      collection(db, 'public_profiles'),
      where('clan_id', '==', clanId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loaded: ClanMember[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        const role = data.role || 'Acolyte';
        return {
          uid: docSnap.id,
          alias: data.alias || `ACOLYTE_${docSnap.id.slice(0, 5)}`,
          role: role,
          clan_role: data.clan_role || 'Member',
          weight: typeof data.weight === 'number' ? data.weight : getRoleWeight(role),
          power: typeof data.power === 'number' ? data.power : 0,
          hill_score: typeof data.hill_score === 'number' ? data.hill_score : (typeof data.power === 'number' ? data.power : 0),
          crew_name: data.crew_name || '',
          is_council: data.is_council === true,
          isKnight: data.isKnight === true,
          isBannerman: data.isBannerman === true
        };
      });
      setMembers(loaded);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'public_profiles');
    });

    return () => unsubscribe();
  }, [clanId]);

  // FIRESTORE LISTENER SUBSCRIPTION 2:
  // Subscribes dynamically to the clan's incoming applicant stream where status is PENDING.
  // Safely updates local applications state to calculate dynamic badge count.
  useEffect(() => {
    if (!clanId || (viewerWeight < 70 && !isSummoned)) {
      setApplications([]);
      setLoadingApps(false);
      return;
    }

    setLoadingApps(true);
    const q = query(
      collection(db, "clans", clanId, "applications"),
      where("status", "==", "PENDING")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loaded = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApplications(loaded);
      setLoadingApps(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `clans/${clanId}/applications`);
      setLoadingApps(false);
    });

    return () => unsubscribe();
  }, [clanId, viewerWeight, isSummoned]);

  // PERMISSION WEIGHT GATING CHECK (Unconditionally placed after hook calls to respect Hook Regulations):
  // Checks if the user is a permitted Officer (weight >= 70) or a guest explicitly summoned to the Enclave.
  if (viewerWeight < 70 && !isSummoned) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 bg-black/85 border border-[#D32F2F] rounded-[8px] shadow-[0_0_40px_rgba(211,47,47,0.2)] text-center gap-2 w-full font-mono">
        <span className="text-4xl mb-1 opacity-30">🚫</span>
        <h3 className="text-sm font-black text-[#D32F2F] uppercase tracking-widest">Access Denied</h3>
        <p className="text-white/75 text-[8px] uppercase tracking-widest mt-1">Clearance Weight 70+ Required</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5 h-[calc(100vh-265px)] min-h-[520px] animate-in fade-in slide-in-from-bottom-5 duration-500 relative w-full overflow-hidden">
      
      {/* COMPACT SUB-TAB HEADER ROW (Tailored for 375px touch interaction with pure text labels) */}
      <div className="flex border border-white/10 bg-black/40 rounded-[6px] overflow-hidden shrink-0">
        {[
          { id: 'CHAT', label: 'Officer Chat' },
          { id: 'BOARD', label: 'Strategy Board' },
          { id: 'RECRUITS', label: 'Pending Recruits', badgeCount: applications.length }
        ].map(t => (
          <button 
            key={t.id} 
            onClick={() => setActiveSubTab(t.id as any)} 
            className={`flex-1 py-2.5 text-[8px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === t.id 
                ? 'bg-white/10 border-b-2 border-[#FFD700] text-[#FFD700]' 
                : 'text-white/75 hover:text-white'
            }`}
          >
            {t.label}
            {t.badgeCount !== undefined && t.badgeCount > 0 && (
              <span className="bg-[#FF6D00] text-black text-[7px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                {t.badgeCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ACTIVE VIEW WRAPPER (Adapts to remaining height dynamically using flex-1) */}
      <div className="flex-1 h-0 min-h-0 flex flex-col overflow-hidden">
        {activeSubTab === 'CHAT' && (
          <EnclaveChat 
            viewerUid={viewerUid}
            viewerWeight={viewerWeight}
            members={members}
            onAction={matrixAction}
            clanId={clanId}
          />
        )}

        {activeSubTab === 'BOARD' && (
          <EnclaveBoard clanId={clanId} />
        )}

        {activeSubTab === 'RECRUITS' && (
          <div className="flex flex-col gap-2 font-mono h-full overflow-hidden bg-black/40 border border-white/5 rounded-[8px] p-3 shadow-2xl">
            <div className="border-b border-white/10 pb-2 shrink-0">
              <h4 className="text-[9px] font-black uppercase tracking-wider text-white/75 italic">Recruit Pipeline</h4>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar no-scrollbar">
              <ClanApplicationVoter clanId={clanId} />
            </div>
          </div>
        )}
      </div>

      {/* SPATIAL VISUAL DECOR (Federation radiance overlay) */}
      <div className="fixed inset-x-0 bottom-0 h-[20%] bg-gradient-to-t from-[#FFD600]/10 to-transparent pointer-events-none -z-10 blur-[80px]" />
    </div>
  );
};

export default ClanEnclave;
