import React, { useState, useEffect, useMemo } from 'react';
import { useBrain } from '../../logic/brainfile';
import { getRoleWeight } from '../../logic/physics';
import { collection, query, orderBy, limit, addDoc, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { ThreadList, EnclaveThread } from './ThreadList';
import { CreateThreadModal } from './CreateThreadModal';

interface EnclaveBoardProps {
  /** Uniquely identifies the clan namespace whose alliance ledger is requested */
  clanId: string;
}

/**
 * EnclaveBoard Component (Strategic Ledger Orchestrator)
 * 
 * Houses permissions checks, real-time Firestore subscriptions, and coordinates state
 * transitions for the 4-state engine (Loading, Error, Empty, and Real-Data).
 * It delegates rendering responsibilities to highly specialized, lightweight sub-components
 * (ThreadList and CreateThreadModal) to maintain absolute scope hygiene and stay under 250 lines.
 * 
 * Sizing layout constraints for 375px:
 * - Employs a dense vertical card structure that ensures absolute touch responsiveness.
 * - Slices and aligns headers and buttons with high-contrast text to maximize scannability.
 */
const EnclaveBoard: React.FC<EnclaveBoardProps> = ({ clanId }) => {
  // HOOK STATE 1: useBrain custom hook to access global session context of the signed-in user (acolyte).
  const { acolyte } = useBrain();
  // HOOK STATE 2: Local state holding the list of fetched alliance tactical threads from Firestore.
  const [threads, setThreads] = useState<EnclaveThread[]>([]);

  // HOOK STATE 3: Boolean loading flag driving the spinner state in our 4-state engine.
  const [loading, setLoading] = useState(true);

  // HOOK STATE 4: Textual error representation captured during Firestore synchronization failures.
  const [error, setError] = useState<string | null>(null);

  // HOOK STATE 5: Overlay visibility toggle for the thread creation form modal.
  const [showCreateModal, setShowCreateModal] = useState(false);

  // PERMISSION WEIGHT ALLOCATION MATH:
  // Decides whether the viewing acolyte possesses sufficient rank hierarchy to access the ledger.
  // 70 is the strict minimum officer weight requirement (representing Mod, Admin, Sergeant, Founder).
  // This mirrors the security rules of the parent Enclave tab and prevents read leaks.
  const viewerWeight = useMemo(() => {
    if (!acolyte) return 0;
    let w = getRoleWeight(acolyte.role || '');
    if (w === 10 && acolyte.isBannerman) w = 50; // Bannerman boost allocation
    return w;
  }, [acolyte]);

  // FIRESTORE LISTENER SUBSCRIPTION:
  // Establishes a real-time reactive onSnapshot feed to synchronise alliance threads.
  // Sorts by timestamp descending to ensure the newest strategic threads are rendered on top,
  // preventing client-side layout sorting lag.
  useEffect(() => {
    if (!clanId) return;

    // Build compound query bound to subcollection with safety limit of 30 records
    const q = query(
      collection(db, 'clans', clanId, 'enclave_threads'),
      orderBy('timestamp', 'desc'),
      limit(30)
    );

    // Subscribe to query snapshot and handle errors natively
    const unsub = onSnapshot(q, (snapshot) => {
      const loaded = snapshot.docs.map(doc => {
        const data = doc.data();
        let timeStr = '';
        if (data.timestamp) {
          try {
            timeStr = new Date(data.timestamp).toISOString().slice(0, 16).replace('T', ' ');
          } catch {
            timeStr = String(data.timestamp);
          }
        } else {
          timeStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
        }
        return {
          id: doc.id,
          classification: data.classification || 'ALLIANCE_INTEL',
          origin_unit: data.origin_unit || 'UNALIGNED',
          title: data.title || 'UNTITLED LEDGER THREAD',
          body: data.body || '',
          author: data.author || 'ANONYMOUS',
          timestamp: timeStr,
          replies: typeof data.replies === 'number' ? data.replies : 1
        } as EnclaveThread;
      });

      setThreads(loaded);
      setLoading(false);
      setError(null);
    }, (err) => {
      // 4-state transition to error upon signal connection loss
      setLoading(false);
      setError('Connection to strategic ledger lost');
      handleFirestoreError(err, OperationType.GET, `clans/${clanId}/enclave_threads`);
    });

    // Cleanup loop: unsubscribes when the component unmounts or clanId is updated
    return () => unsub();
  }, [clanId]);

  /**
   * Submits a newly created tactical thread to Firestore
   * 
   * @param title Sanitized, safety-filtered thread title
   * @param classification Category tag (TOP_SECRET, ALLIANCE_INTEL, UNIT_AUDIT)
   * @param initialMsg Safety-filtered briefing text
   * @returns boolean indicating whether the write was successful
   */
  const handleCreateSubmit = async (
    title: string,
    classification: 'TOP_SECRET' | 'ALLIANCE_INTEL' | 'UNIT_AUDIT',
    initialMsg: string
  ): Promise<boolean> => {
    if (!clanId) return false;

    try {
      await addDoc(collection(db, 'clans', clanId, 'enclave_threads'), {
        title: title.toUpperCase(),
        body: initialMsg.slice(0, 2000), // the opening message used to be thrown away
        classification,
        origin_unit: acolyte?.crew_name || 'UNALIGNED',
        author: acolyte?.alias || 'ME',
        uid: acolyte?.uid, // rules verify uid/author against the real profile
        timestamp: Date.now(),
        replies: 1
      });
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `clans/${clanId}/enclave_threads`);
      return false;
    }
  };

  // Immediate layout gate for unauthorized players: prevents DOM pollution.
  if (viewerWeight < 70) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#101014] p-6 rounded-[12px] border border-white/5 shadow-2xl min-h-[200px]">
        <span className="text-[#FFD600] font-mono text-[10px] font-black tracking-widest uppercase text-center leading-normal">
          Enclave Access Restricted to Officers and Above
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 font-mono h-full overflow-hidden bg-black/40 border border-white/5 rounded-[12px] p-4 shadow-inner relative">
      
      {/* SECTION HEADER (Stretched with generous negative space to fit 375px touchscreen layout) */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-col gap-1">
          <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/75 italic">
            Alliance Strategic Ledger
          </h4>
          <div>
            <span className="text-[7px] bg-white/5 px-1.5 py-0.5 rounded text-white/65 font-black uppercase tracking-wider">
              Federation Grade
            </span>
          </div>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="w-full bg-white/5 border border-white/10 text-white py-2 rounded-[6px] text-[9px] font-black uppercase hover:bg-white/10 transition-all cursor-pointer text-center active:scale-[0.98]"
        >
          Create Alliance Thread
        </button>
      </div>

      {/* 4-STATE CLIENT VIEWS */}
      {error ? (
        <div className="flex-1 flex flex-col items-center justify-center p-4 border border-red-900/30 bg-red-950/15 rounded-[8px] text-center min-h-[150px]">
          <span className="text-[10px] text-red-400 font-bold uppercase tracking-wider mb-1">
            Tactical Ledger Link Down
          </span>
          <p className="text-[8px] text-red-500/80 uppercase tracking-widest leading-relaxed">
            {error}
          </p>
        </div>
      ) : loading ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center min-h-[150px]">
          <div className="w-4 h-4 border-2 border-t-transparent border-[#FFD600] rounded-full animate-spin mb-2" />
          <span className="text-[8px] text-white/65 uppercase font-black tracking-widest animate-pulse">
            Syncing Ledger Channels...
          </span>
        </div>
      ) : (
        <ThreadList threads={threads} />
      )}

      {/* CREATE THREAD MODAL OVERLAY */}
      {showCreateModal && (
        <CreateThreadModal 
          onSubmit={handleCreateSubmit}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};

export default EnclaveBoard;
