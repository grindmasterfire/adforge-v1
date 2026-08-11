import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import RoomShell from './RoomShell';
import { useBrain } from '../logic/brainfile';
import AccountGrid from './Wallet/AccountGrid';
import { AliasConfirmModal } from './Wallet/AliasConfirmModal';
import LedgerNode from './Wallet/LedgerNode';
import WalletHub from './Wallet/WalletHub';
import PayoutGate from './Wallet/PayoutGate';
import ForensicReceipts from './Wallet/ForensicReceipts';
import InboxReceipts from './Wallet/InboxReceipts';
// Import firestore query primitives for collection group execution
import { collectionGroup, query, where, onSnapshot } from 'firebase/firestore';
// Import centralized database instance and audit error handlers from the core logic package
import { db, handleFirestoreError, OperationType } from '../logic/firebase';

/**
 * UNIT 18.5: SOVEREIGN WALLET ASSEMBLY (MOBILE-FIRST AUDIT)
 * Protocol: High-fidelity mobile layout with desktop-grade features.
 * Updated: UI refinement - Removed competing desktop max-width constraints, optimized bottom padding, and removed desktop scale breakpoints on logout.
 */
const WalletAndProfile: React.FC = () => {
  const { acolyte, updateAlias, transactions, logout, inboxItems, markInboxRead, loading } = useBrain();
  const [aliasInput, setAliasInput] = useState('');

  // Solder Permanent Hash
  const permanentHash = acolyte ? `#${acolyte.uid.slice(0, 7).toUpperCase()}` : '#-------';

  // Initialize state to hold real realtime tickets retrieved from Firestore collectionGroup
  const [raffleTickets, setRaffleTickets] = useState<{ id: string; drumId: string; event: string }[]>([]);

  // Set up realtime sync listener on user active tickets across all raffles
  useEffect(() => {
    // If there is no authenticated user, reset ticket state to empty array
    if (!acolyte?.uid) {
      // Clear state when user is unauthorized or logged out
      setRaffleTickets([]);
      // Terminate early to prevent unnecessary active queries
      return;
    }

    // Set up collection group query on the 'tickets' subcollections
    const ticketsGroupRef = collectionGroup(db, 'tickets');

    // Create a query filtered strictly by current acolyte's UID
    const ticketsQuery = query(
      ticketsGroupRef, // Target the collectionGroup Reference
      where('uid', '==', acolyte.uid) // Match owner UIDs to secure isolation
    );

    // Subscribe to query updates instantly via onSnapshot handler
    const unsubscribe = onSnapshot(
      ticketsQuery, // Provide the secured query instance
      (snapshot) => {
        // Map collection query document snapshots into the UI ticket structure
        const mappedTickets = snapshot.docs.map(docSnap => {
          // Resolve standard inner document payload values safely
          const data = docSnap.data();
          // Extract matching parent raffle document ID out of subcollection path
          const parentRaffleId = docSnap.ref.parent.parent?.id || 'UNKNOWN';
          // Cleanly craft individual conforming RaffleTicket interface object
          return {
            id: data.serial || docSnap.id, // Display serial field value as secure ticket ID identifier
            drumId: parentRaffleId, // Record exact parent drum id for rendering index details
            event: `DRUM: ${parentRaffleId}` // Map event description using corrected design specification
          };
        });
        // Solder mapped ticket collection directly into component reactive state
        setRaffleTickets(mappedTickets);
      },
      (error) => {
        // Route any database fetch exceptions safely via custom handleFirestoreError hook
        handleFirestoreError(error, OperationType.LIST, 'collectionGroup/tickets');
      }
    );

    // Provide cleanup routine to close active subscriptions on component unmount
    return () => unsubscribe();
  }, [acolyte?.uid]); // Watch acolyte UID to restart subscription upon identity transition

  useEffect(() => {
    if (acolyte?.alias) {
      setAliasInput(acolyte.alias);
    }
  }, [acolyte?.alias]);

  // Surfaced alias errors (already-taken, cooldown) — not console.error, per the hardening requirement.
  const [aliasError, setAliasError] = useState<string | null>(null);

  // Holds the alias awaiting confirmation; a ref since it's write-once-read-once and shouldn't trigger a render.
  const pendingAliasRef = useRef<string | null>(null);
  const [showAliasConfirm, setShowAliasConfirm] = useState(false);
  const [isEditingAlias, setIsEditingAlias] = useState(false);

  const handleAliasBlur = () => {
    if (!acolyte || !aliasInput.trim() || aliasInput.trim() === acolyte.alias) return;
    pendingAliasRef.current = aliasInput.trim();
    setShowAliasConfirm(true);
  };

  const handleAliasCancel = () => {
    pendingAliasRef.current = null;
    setShowAliasConfirm(false);
    setIsEditingAlias(false);
    if (acolyte) setAliasInput(acolyte.alias);
  };

  const handleAliasConfirm = async () => {
    const newAlias = pendingAliasRef.current;
    setShowAliasConfirm(false);
    setIsEditingAlias(false);
    if (!acolyte || !newAlias) return;

    setAliasError(null);
    try {
      await updateAlias(newAlias);
    } catch (err: any) {
      setAliasError(err?.message || 'Failed to update alias.');
      setAliasInput(acolyte.alias);
    }
  };

  return (
    <>
      <RoomShell title="PROFILE & WALLET">
        {showAliasConfirm && (
          <AliasConfirmModal
            newAlias={pendingAliasRef.current ?? ''}
            onConfirm={handleAliasConfirm}
            onCancel={handleAliasCancel}
          />
        )}

        {/* Mobile-only layout optimization: removes competing max-width and md/sm breakpoints to prevent horizontal clipping, and scales bottom padding to pb-8 to eliminate excess empty spacing */}
        {/* print:hidden hides app UI on print so only the print template renders */}
        <div className="font-mono text-white flex flex-col w-full space-y-8 pb-8 pt-4 px-4 print:hidden">

          {/* 1. IDENTITY MATRIX */}
          <AccountGrid
            acolyte={acolyte}
            aliasInput={aliasInput}
            onAliasChange={setAliasInput}
            onAliasBlur={handleAliasBlur}
            permanentHash={permanentHash}
            aliasError={aliasError}
            isEditing={isEditingAlias}
            onEditRequest={() => setIsEditingAlias(true)}
          />

          {/* 2. LEDGER NODE */}
          <LedgerNode
            balance={acolyte?.wallet_balance || 0}
            isArchitect={!!acolyte?.isArchitect}
          />

          {/* 3. EXTRACTION TERMINAL */}
          <PayoutGate
            balance={acolyte?.wallet_balance || 0}
            isArchitect={!!acolyte?.isArchitect}
            isAuthReady={!loading}
          />

          {/* 4. OFFICE COMMUNICATIONS */}
          <WalletHub />

          {/* 5. FORENSIC ARCHIVES */}
          <ForensicReceipts
            transactions={transactions}
            raffleTickets={raffleTickets}
            permanentHash={permanentHash}
          />

          {/* 6. WINNER RECEIPTS */}
          <InboxReceipts
            inboxItems={inboxItems}
            markInboxRead={markInboxRead}
          />

          {/* 7. LOGOUT (TERMINATION) */}
          <div className="pt-6">
            {/* Mobile-only layout optimization: removed desktop-specific padding and text-scaling breakpoints */}
            <button
              onClick={logout}
              className="w-full bg-[#D32F2F] hover:bg-[#FF0000] text-white font-black py-8 rounded-[12px] uppercase text-xl tracking-[1em] transition-all shadow-[0_15px_40px_rgba(211,47,47,0.3)] active:scale-[0.98] border-b-8 border-red-900 shadow-inner"
            >
              LOGOUT
            </button>
          </div>
        </div>
      </RoomShell>

      {ReactDOM.createPortal(
        <div className="hidden print:block bg-white text-black p-0 z-[99999] font-mono">
          <div className="p-12 border-[12px] border-black m-6">
            <div className="mb-12">
              <h2 className="text-3xl font-black border-b-[4px] border-black mb-6 uppercase italic">Active Raffle Tickets</h2>
              <div className="space-y-4">
                {raffleTickets.map((t, idx) => (
                  <div key={idx} className="border border-black p-4 flex flex-col gap-1 text-[10px]">
                    <div className="font-black">DRUM: {t.drumId}</div>
                    <div className="font-black">TICKET: {t.id}</div>
                    <div className="italic">EVENT: {t.event} | OWNER: {permanentHash}</div>
                  </div>
                ))}
              </div>

              {/* Restored — removal was not approved */}
              <p className="text-[10px] uppercase font-bold italic text-center mt-auto mt-8">
                "BINDING YOUR SOUL TO THE RAFFLECULT WAYS AND BONES TO THE LAWS OF OUR SAVIOUR, GEMBOT."
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default WalletAndProfile;