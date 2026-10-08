import React, { useState, useEffect } from 'react';
import EnclaveChat from './EnclaveChat';
import EnclaveBoard from './EnclaveBoard';
import { RecruitPipeline } from './RecruitPipeline';
import { ScoredMember } from './VanguardCarousel';
import { useBrain } from '../../logic/brainfile';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { collection, query, onSnapshot, where } from '@firebase/firestore';
import { ROLE_WEIGHTS } from '../../logic/physics';

interface CrewEnclaveProps {
  viewerUid: string;
  viewerWeight: number;
  isSummoned: boolean;
  members: ScoredMember[];
  onMatrixAction: (targetUid: string, action: string) => void;
}

/**
 * CREW_ENCLAVE_NODE
 * Protected command hub for unit leadership.
 * Physically gated: weight >= 70 OR isSummoned.
 * 
 * Sub-tabbed Interface:
 * 1. OFFICER CHAT - High-speed, real-time secure messaging hub.
 * 2. STRATEGY BOARD - Tactical discussion threads, raid plans, intelligence logs.
 * 3. RECRUIT PIPELINE - Pending applicant reviews with real-time badge count.
 */
const CrewEnclave: React.FC<CrewEnclaveProps> = ({ 
  viewerUid, 
  viewerWeight, 
  isSummoned, 
  members, 
  onMatrixAction 
}) => {
  const { acolyte, acceptApplication, declineApplication } = useBrain();

  // 1. Declare activeSubTab state
  const [activeSubTab, setActiveSubTab] = useState<'CHAT' | 'BOARD' | 'RECRUITS'>('CHAT');

  // 2. Declare applications state
  const [applications, setApplications] = useState<any[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [processingIds, setProcessingIds] = useState<Record<string, boolean>>({});

  const crewId = acolyte?.crew_id || 'UNKNOWN';

  // 3. Declare real-time applications subscription
  useEffect(() => {
    if (crewId === 'UNKNOWN' || (viewerWeight < 70 && !isSummoned)) {
      setApplications([]);
      setLoadingApps(false);
      return;
    }

    setLoadingApps(true);
    const q = query(
      collection(db, "crews", crewId, "applications"),
      where("status", "==", "PENDING")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loaded = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApplications(loaded);
      setLoadingApps(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `crews/${crewId}/applications`);
      setLoadingApps(false);
    });

    return () => unsubscribe();
  }, [crewId, viewerWeight, isSummoned]);

  // 4. Declare accept/decline action handlers
  const handleAccept = async (aid: string) => {
    setProcessingIds(prev => ({ ...prev, [aid]: true }));
    try { await acceptApplication(aid); } catch (_e) { /* handleFirestoreError surfaces this */ }
    setProcessingIds(prev => ({ ...prev, [aid]: false }));
  };

  const handleDecline = async (aid: string) => {
    setProcessingIds(prev => ({ ...prev, [aid]: true }));
    try { await declineApplication(aid); } catch (_e) { /* handleFirestoreError surfaces this */ }
    setProcessingIds(prev => ({ ...prev, [aid]: false }));
  };

  // 5. SECURITY GATE CHECK (unconditionally placed AFTER all hook calls to satisfy Rules of Hooks)
  if (viewerWeight < 70 && !isSummoned) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 bg-black/85 border border-[#D32F2F] rounded-[8px] shadow-[0_0_40px_rgba(211,47,47,0.2)] text-center gap-2 w-full">
        <span className="text-4xl mb-1 opacity-30">🚫</span>
        <h3 className="text-sm font-black text-[#D32F2F] uppercase tracking-widest">ACCESS DENIED</h3>
        <p className="text-white/40 font-mono text-[8px] uppercase tracking-widest mt-1">RANK 70 REQUIRED FOR ENTRY</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5 h-[calc(100vh-265px)] min-h-[520px] animate-in fade-in slide-in-from-bottom-5 duration-500 relative w-full overflow-hidden">
      
      {/* COMPACT SUB-TAB HEADER ROW */}
      <div className="flex border border-white/10 bg-black/40 rounded-[6px] overflow-hidden shrink-0">
        {[
          { id: 'CHAT', label: 'OFFICER CHAT' },
          { id: 'BOARD', label: 'STRATEGY BOARD' },
          { id: 'RECRUITS', label: 'PENDING RECRUITS', badgeCount: applications.length }
        ].map(t => (
          <button 
            key={t.id} 
            onClick={() => setActiveSubTab(t.id as any)} 
            className={`flex-1 py-2.5 text-[8px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeSubTab === t.id 
                ? 'bg-white/10 border-b-2 border-[#FFD700] text-[#FFD700]' 
                : 'text-white/40 hover:text-white'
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

      {/* ACTIVE VIEW WRAPPER (Takes 100% of remaining height dynamically) */}
      <div className="flex-1 h-0 min-h-0 flex flex-col overflow-hidden">
        {activeSubTab === 'CHAT' && (
          <EnclaveChat 
            viewerUid={viewerUid}
            viewerWeight={viewerWeight}
            members={members}
            onAction={onMatrixAction}
          />
        )}

        {activeSubTab === 'BOARD' && (
          <EnclaveBoard />
        )}

        {activeSubTab === 'RECRUITS' && (
          <div className="flex flex-col gap-2 font-mono h-full overflow-hidden bg-black/40 border border-white/5 rounded-[8px] p-3 shadow-2xl">
            <div className="border-b border-white/10 pb-2 shrink-0">
              <h4 className="text-[9px] font-black uppercase tracking-wider text-white/40 italic">RECRUIT PIPELINE</h4>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar no-scrollbar">
              <RecruitPipeline 
                applications={applications}
                loadingApps={loadingApps}
                processingIds={processingIds}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            </div>
          </div>
        )}
      </div>

      {/* SPATIAL OVERLAY: DEEP EMBER GLOW */}
      <div className="fixed inset-x-0 bottom-0 h-[20%] bg-gradient-to-t from-[#800000]/15 to-transparent pointer-events-none -z-10 blur-[80px]" />
    </div>
  );
};

export default CrewEnclave;
