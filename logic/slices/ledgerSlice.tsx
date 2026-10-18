import { useState, useRef, useCallback, useEffect } from 'react';
import { collection, doc, query, orderBy, limit, onSnapshot, updateDoc } from '@firebase/firestore';
import { db, OperationType, handleFirestoreError, callFunction } from '../firebase';
import { AcolyteTransaction, AcolyteData, InboxItem } from '../../types';

/**
 * LEDGER_SLICE_V1.4 - MILESTONE ARBITRAGE ENABLED
 * Sovereign financial coordination node.
 * Protocol: Read-only ledger views; every balance change is a Cloud Function call.
 */
export const useLedger = (currentUser: { uid: string } | null, acolyte: AcolyteData | null) => {
  const [transactions, setTransactions] = useState<AcolyteTransaction[]>([]);
  const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
  const settlementInProgress = useRef(false);

  // REAL-TIME INBOX LISTENER — MAPS DOCUMENT INBOX TO READABLE STATE
  useEffect(() => {
    if (!currentUser) {
      setInboxItems([]);
      return;
    }
    const q = query(
      collection(db, "users", currentUser.uid, "inbox"),
      orderBy("created_at", "desc")
    );
    return onSnapshot(q, (snap) => {
      setInboxItems(
        snap.docs.map(d => ({
          id: d.id,
          ...d.data()
        } as unknown as InboxItem))
      );
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}/inbox`);
    });
  }, [currentUser?.uid]);

  /**
   * markInboxRead: SETS UNREAD RECEIPTS TO READ VIA ATOMIC FIRESTORE COMMAND
   */
  const markInboxRead = useCallback(async (id: string) => {
    if (!currentUser) return;
    try {
      const inboxRef = doc(db, "users", currentUser.uid, "inbox", id);
      await updateDoc(inboxRef, { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}/inbox/${id}`);
    }
  }, [currentUser]);

  // Last successful settle (ms). Re-runs on each return to the hub, at most every
  // 2 minutes, so wins released or escrow paid mid-session bank without a restart
  const settlementExecuted = useRef(0);

  useEffect(() => {
    if (!currentUser) {
      setTransactions([]);
      settlementExecuted.current = 0;
      return;
    }
    const q = query(collection(db, "users", currentUser.uid, "transactions"), orderBy("timestamp", "desc"), limit(50));
    return onSnapshot(q, (snap) => {
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() } as AcolyteTransaction)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}/transactions`);
    });
  }, [currentUser?.uid]);

  const settleArrears = useCallback(async () => {
    if (!currentUser || settlementInProgress.current || Date.now() - settlementExecuted.current < 120000) return;

    settlementInProgress.current = true;
    try {
      await callFunction('settleArrears', {});
      settlementExecuted.current = Date.now();
    } catch {
      // Network failure on login — server retries arrears; non-critical, swallow silently
    } finally {
      settlementInProgress.current = false;
    }
  }, [currentUser]);

  return {
    transactions,
    inboxItems,
    markInboxRead,
    settleArrears,
    generateForensicProof: (drum: string, ticket: string) => `${drum}:${ticket}`.toUpperCase()
  };
};
