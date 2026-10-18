import React, { useMemo, useState, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { getRoleWeight, ROLE_WEIGHTS } from '../../logic/physics';
import { collection, query, onSnapshot, orderBy, limit } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { EnclaveThread, ThreadList } from './ThreadList';
import { ThreadCompose } from './ThreadCompose';

/** Default offline / backup fallback strategy discussions when network is disconnected or visitor is unauthorized */
const DEFAULT_OFFLINE_THREADS: EnclaveThread[] = [
  { id: 'T1', category: 'ANNOUNCEMENT', title: 'NEW ENFORCEMENT LAW: 744H HARD-LOCK ACTIVE', author: 'FOUNDER PRIME', hash: '8F92A0284210', timestamp: '2026-03-01 09:00', replies: 5 },
  { id: 'T2', category: 'RAID_PLANNING', title: 'SECTOR 9 PENETRATION STRATEGY', author: 'SERGEANT STRIKE', hash: 'K92Z11183342', timestamp: '2026-03-02 14:22', replies: 12 },
  // Copy pass: internal "NODE" identifier replaced with user-facing author label
  { id: 'T3', category: 'INTEL_LOG', title: 'VISITOR ROSTER AUDIT V1.3', author: 'Admin', hash: 'X0P492210012', timestamp: '2026-03-03 11:15', replies: 2 },
];

/**
 * EnclaveBoard Component (Strategy Board View)
 * Manages secure strategy thread discussion board, enforcing strict role gates.
 * Now acts as a standalone, full-height sub-view under the new sub-tabs.
 */
const EnclaveBoard: React.FC = () => {
  const { acolyte } = useBrain();
  const isArchitect = !!acolyte?.isArchitect;

  // Real-time strategy board discussion threads
  const [threads, setThreads] = useState<EnclaveThread[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const crewId = acolyte?.crew_id || 'UNKNOWN';

  /**
   * Resolves the current visitor's weight based on their active assigned crew role.
   * Special exception: Bannerman flag raises standard Acolyte weight status to Bannerman levels.
   */
  const viewerWeight = useMemo(() => {
    if (!acolyte) return 0;
    if (isArchitect) return ROLE_WEIGHTS.Founder; // Architects obtain ultimate authority
    let w = getRoleWeight(acolyte.role || '');
    if (w === ROLE_WEIGHTS.Acolyte && acolyte.isBannerman) w = ROLE_WEIGHTS.Bannerman;
    return w;
  }, [acolyte, isArchitect]);

  /**
   * Secure Firestore Subscription: Enclave Threads
   * Fetches the 30 most recent threads published inside the enclave.
   * If offline or unauthorized, falls back to offline stub placeholders to preserve UI flow.
   */
  useEffect(() => {
    // Security Guard: If unauthorized, fallback immediately to default stubs. No server requests allowed.
    if (crewId === 'UNKNOWN' || viewerWeight < ROLE_WEIGHTS.Mod) {
      setThreads(DEFAULT_OFFLINE_THREADS);
      return;
    }

    // Sort by timestamp in descending order so newest intelligence always sits at the top of the board
    const q = query(
      collection(db, 'crews', crewId, 'enclave_threads'),
      orderBy('timestamp', 'order' in db ? 'asc' : 'desc'),
      limit(30)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loaded = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        const t = data.timestamp ? new Date(data.timestamp) : new Date();
        const timeStr = isNaN(t.getTime()) ? String(data.timestamp) : t.toISOString().slice(0, 16).replace('T', ' ');
        return {
          id: docSnap.id,
          category: data.category || 'INTEL_LOG',
          title: data.title || 'UNTITLED_THREAD',
          author: data.author || 'ANONYMOUS',
          hash: data.hash || 'UNKNOWN',
          timestamp: timeStr,
          replies: typeof data.replies === 'number' ? data.replies : 0
        } as EnclaveThread;
      });

      if (loaded.length > 0) {
        const sorted = [...loaded].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setThreads(sorted);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `crews/${crewId}/enclave_threads`);
    });

    return () => unsubscribe();
  }, [crewId, viewerWeight]);

  /** Helper to map thread categories to specific high-contrast neon borders */
  const getCatColor = (cat: string) => {
    if (cat === 'ANNOUNCEMENT') return 'text-[#FFD600] border-[#FFD600]/30';
    if (cat === 'RAID_PLANNING') return 'text-[#FF6D00] border-[#FF6D00]/30';
    return 'text-white border-white/30';
  };

  // Guard Clause: Block display entirely if visitor doesn't have appropriate moderator privileges
  if (viewerWeight < ROLE_WEIGHTS.Mod) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#101014] p-3 rounded-[8px] border border-white/5 shadow-2xl">
        <span className="text-[#FFD600] font-mono text-[9px] font-black tracking-wider uppercase text-center">
          OFFICER ACCESS REQUIRED
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5 font-mono h-full overflow-hidden bg-black/40 border border-white/5 rounded-[8px] p-3 shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5 shrink-0">
        <h4 className="text-[9px] font-black uppercase tracking-wider text-white/75 italic">STRATEGY LEDGER ENCLAVE</h4>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="bg-white/5 border border-white/10 text-white px-2.5 py-1 rounded-[4px] text-[8px] font-black uppercase hover:bg-white/10 transition-all cursor-pointer"
        >
          CREATE THREAD
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar no-scrollbar">
        <ThreadList threads={threads} getCatColor={getCatColor} />
      </div>

      {/* CREATE THREAD MODAL */}
      {showCreateModal && (
        <ThreadCompose 
          crewId={crewId}
          authorAlias={acolyte?.alias || 'ME'}
          authorUid={acolyte?.uid || ''}
          onSuccess={() => setShowCreateModal(false)}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};

export default EnclaveBoard;
