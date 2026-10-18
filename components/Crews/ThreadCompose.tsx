import React, { useState } from 'react';
import { gembotSentinel } from '../../logic/sentinel';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { collection, addDoc } from '@firebase/firestore';

/**
 * Properties required by the ThreadCompose component to securely create a thread inside the crew's enclave.
 */
interface ThreadComposeProps {
  /** The current active crew identifier where the thread will be created. */
  crewId: string;
  /** The alias of the creating member, used for labeling the author of the thread. */
  authorAlias: string;
  /** The unique identifier of the creating member, used for generating the cryptographic hash. */
  authorUid: string;
  /** Callback fired once the thread is successfully created, allowing the parent component to refresh or close modal. */
  onSuccess: () => void;
  /** Callback to allow the user to close/cancel the creation flow. */
  onClose: () => void;
}

/**
 * ThreadCompose Component
 * 
 * Provides a secure, validated modal form interface to compose and transmit new strategy threads.
 * Runs gembotSentinel() — a synchronous client-side regex filter. No model call, no async
 * operation. Fast, deterministic PII and social-engineering pattern matching only.
 */
export const ThreadCompose: React.FC<ThreadComposeProps> = ({
  crewId,
  authorAlias,
  authorUid,
  onSuccess,
  onClose,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'ANNOUNCEMENT' | 'RAID_PLANNING' | 'INTEL_LOG'>('INTEL_LOG');
  const [initialMsg, setInitialMsg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Validates inputs using the Gembot security sentinel and commits the validated thread structure to Firestore.
   * 
   * Business Logic & Security Actions:
   * 1. Gembot Sentinel Verification: Both Title and Content undergo synchronous regex-based pattern matching (no model call).
   * 2. Sanitization: Converts title to uppercase for uniform dashboard display.
   * 3. Anonymity hashing: Converts the last 7 characters of the author's uid to an uppercase hash to maintain secure identity markers.
   * 4. State tracking: Locks submission buttons to prevent accidental double-posting (race conditions in Firestore).
   */
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !initialMsg.trim() || crewId === 'UNKNOWN') return;

    setIsSubmitting(true);
    setError(null);

    // Run the text through Gembot's private filter to enforce secure communication practices
    const sentinelTitle = gembotSentinel(newTitle, 'PRIVATE');
    const sentinelMsg = gembotSentinel(initialMsg, 'PRIVATE');

    // Business Rule Check: Block submission immediately if either field fails sentinel checks.
    if (!sentinelTitle.allowed || !sentinelMsg.allowed) {
      setError(sentinelTitle.reason || sentinelMsg.reason || 'BLOCKED_BY_GEMBOT');
      setIsSubmitting(false);
      return;
    }

    try {
      // Write the new Enclave Thread to Firestore under the crew's secure nested subcollection.
      // Firestore rules require the creator to be a verified member of this specific crewId.
      await addDoc(collection(db, 'crews', crewId, 'enclave_threads'), {
        title: sentinelTitle.filtered.toUpperCase(),
        body: sentinelMsg.filtered.slice(0, 2000), // the opening message used to be thrown away
        category: newCategory,
        author: authorAlias,
        uid: authorUid, // rules verify uid == auth.uid and author == real alias
        hash: authorUid ? authorUid.slice(-7).toUpperCase() : 'UNKNOWN',
        timestamp: Date.now(),
        replies: 1, // First post acts as the initial reply/anchor of the thread
      });

      // Clear input fields and trigger successful callback handler to dismiss modal views
      setNewTitle('');
      setInitialMsg('');
      onSuccess();
    } catch (err) {
      // Capture and handle Firestore write permissions or connection failures gracefully
      handleFirestoreError(err, OperationType.CREATE, `crews/${crewId}/enclave_threads`);
      setError('TRANSMISSION_FAILED_CHECK_NETWORK');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 font-mono">
      <div className="w-full max-w-lg bg-[#21222C] border border-white/10 rounded-[12px] p-6 shadow-2xl font-mono text-white animate-in zoom-in-95 duration-300">
        <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
          <h3 className="text-sm font-black uppercase tracking-widest text-[#FFD600]">
            CREATE ENCLAVE STRATEGY THREAD
          </h3>
          <button 
            type="button"
            onClick={onClose}
            className="text-white/45 hover:text-white text-xs"
          >
            CLOSE
          </button>
        </div>

        {/* Security Alert Log when input is rejected by Gembot Sentinel */}
        {error && (
          <div className="bg-[#D32F2F]/20 text-[#D32F2F] border border-[#D32F2F]/40 p-3 rounded-[4px] text-[8px] font-black uppercase tracking-widest mb-4">
            Gembot Security Solder Gate: {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black uppercase tracking-widest text-white/75">Category</label>
            <select 
              value={newCategory}
              onChange={e => setNewCategory(e.target.value as any)}
              className="bg-black/40 border border-white/10 rounded-[6px] p-2.5 text-xs text-[#FF6D00] focus:outline-none focus:border-[#FF6D00]/50"
            >
              <option value="INTEL_LOG">INTEL LOG</option>
              <option value="RAID_PLANNING">RAID PLANNING</option>
              <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black uppercase tracking-widest text-white/75">Thread Brief / Title</label>
            <input 
              type="text"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder="E.G. COORDINATION FOR SECTOR 9 EXTRACTIONS..."
              required
              className="bg-black/40 border border-white/10 rounded-[6px] p-2.5 text-xs text-white placeholder-white/20 uppercase font-bold focus:outline-none focus:border-[#FFD600]/30"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] font-black uppercase tracking-widest text-white/75">Full Instructions Overview</label>
            <textarea 
              value={initialMsg}
              onChange={e => setInitialMsg(e.target.value)}
              placeholder="ENTER SECURE OBJECTIVES OR INSTRUCTIONS..."
              required
              className="bg-black/40 border border-white/10 rounded-[6px] p-2.5 text-xs text-white placeholder-white/20 h-24 uppercase resize-none focus:outline-none focus:border-[#FFD600]/30"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
            <button 
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="bg-white/5 hover:bg-white/10 text-white/80 hover:text-white px-5 py-2.5 rounded-[6px] text-[9px] font-black uppercase disabled:opacity-30"
            >
              CANCEL
            </button>
            <button 
              type="submit"
              disabled={!newTitle.trim() || !initialMsg.trim() || isSubmitting}
              className="bg-[#D32F2F] hover:bg-red-700 text-white px-6 py-2.5 rounded-[6px] text-[9px] font-black uppercase disabled:opacity-20 transition-all border-b-2 border-red-900"
            >
              {isSubmitting ? 'TRANSMITTING...' : 'TRANSMIT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
