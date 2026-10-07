import { useState, useRef, useCallback, useEffect } from 'react';
import { collection, doc, writeBatch, runTransaction, increment, serverTimestamp, query, orderBy, limit, onSnapshot, updateDoc } from '@firebase/firestore';
import { db, auth, OperationType, handleFirestoreError, callFunction } from '../firebase';
import { AcolyteTransaction, TransactionType, LedgerImpact, AcolyteData, InboxItem } from '../../types';
import { COIN_VAL, PAYOUT_MIN } from '../physics';

/**
 * LEDGER_SLICE_V1.4 - MILESTONE ARBITRAGE ENABLED
 * Sovereign financial coordination node.
 * Protocol: Atomic arbitrage and arrears management.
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

  const settlementExecuted = useRef(false);

  useEffect(() => {
    if (!currentUser) {
      setTransactions([]);
      settlementExecuted.current = false;
      return;
    }
    const q = query(collection(db, "users", currentUser.uid, "transactions"), orderBy("timestamp", "desc"), limit(50));
    return onSnapshot(q, (snap) => {
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() } as AcolyteTransaction)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}/transactions`);
    });
  }, [currentUser?.uid]);

  const updateBalanceWithReceipt = useCallback(async (
    amount: number, target: LedgerImpact, type: TransactionType, message: string, matrix?: any
  ) => {
    if (!currentUser) return;
    const batch = writeBatch(db);
    const userRef = doc(db, "users", currentUser.uid);
    const floorAmount = Math.floor(amount);
    const balanceNode = target === 'WALLET' ? 'wallet_balance' : 'escrow_balance';

    batch.update(userRef, { [balanceNode]: increment(floorAmount) });
    batch.set(doc(collection(userRef, "transactions")), {
      timestamp: serverTimestamp(),
      type,
      delta: floorAmount,
      message,
      ledger_impact: target,
      settled: target === 'WALLET',
      matrix: matrix || null
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}/transactions`);
    }
  }, [currentUser]);

  /**
   * executeMilestoneHandshake: THE CONTRA-CREDIT SOLDER
   * Math Law: 1000:1 Base -> 20% Co-op Discount applied to Wallet Balance.
   * Migrated to secure server-side Cloud Function validation to enforce Ledger Law (Sprint 14)
   */
  const executeMilestoneHandshake = useCallback(async (workstationId: string, offerName: string) => {
    if (!currentUser || !acolyte) return "AUTH_REQUIRED";

    try {
      await callFunction('executeMilestoneHandshake', { workstationId, offerName });
      return null;
    } catch (err: any) {
      if (err.code === "failed-precondition" || err.message?.includes("balance") || err.message?.includes("funds")) {
        return "PROTOCOL_VIOLATION: INSUFFICIENT_LIQUIDITY";
      }
      return err.message || "EXECUTION_FAULT";
    }
  }, [currentUser, acolyte]);

  const settleArrears = useCallback(async () => {
    if (!currentUser || settlementInProgress.current || settlementExecuted.current) return;

    settlementInProgress.current = true;
    try {
      await callFunction('settleArrears', {});
      settlementExecuted.current = true;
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
    updateBalanceWithReceipt,
    executeMilestoneHandshake,
    settleArrears,
    generateForensicProof: (drum: string, ticket: string) => `${drum}:${ticket}`.toUpperCase()
  };
};

/**
 * executePayout: Atomic payout engine using a single write batch.
 * Mandated: Math.floor used for all monetary nodes.
 */
export const executePayout = async (method: string, coinAmount: number) => {
  if (coinAmount < PAYOUT_MIN) {
    throw new Error(`PROTOCOL_VIOLATION: COIN_AMOUNT_BELOW_MIN (${coinAmount}/${PAYOUT_MIN})`);
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error("AUTH_REQUIRED");
  }

  const usdAmountBase = Math.floor(coinAmount / COIN_VAL);
  const usdAmount = method === 'GOOGLE_PLAY' ? Math.floor(usdAmountBase * 1.10) : usdAmountBase;

  const userRef  = doc(db, "users", user.uid);
  const txnRef   = doc(collection(userRef, "transactions")); // new ID allocated before transaction

  try {
    await runTransaction(db, async (txn) => {
      const snap = await txn.get(userRef);
      const currentBalance = Math.floor(snap.data()?.wallet_balance ?? 0);
      // Atomic guard — prevents two concurrent payouts from racing into negative balance
      if (currentBalance < coinAmount) {
        throw new Error("PROTOCOL_VIOLATION: INSUFFICIENT_LIQUIDITY");
      }
      txn.update(userRef, { wallet_balance: increment(-coinAmount) });
      txn.set(txnRef, {
        type: 'PAYOUT',
        delta: -coinAmount,
        usdValue: usdAmount,
        method,
        timestamp: serverTimestamp(),
        message: 'PAYOUT INITIATED — PENDING EXTERNAL PROCESSING',
        ledger_impact: 'WALLET'
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/transactions`);
  }
};