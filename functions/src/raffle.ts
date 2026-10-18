import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import * as crypto from 'crypto';
import { assertNotBanned } from './raffleBanCheck';
import { stakeFields, ALLIANCE_STAKE_WEIGHT, PUBLIC_STAKE_WEIGHT } from './stakePoints';
import { isRoyaltyMember } from './royalty';

// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * Generate a cryptographically secure 10-char ticket serial prefixed with "T-"
 * format: T- + 10 random uppercase alphanumeric chars
 * Canon Reference: Eternal ID Law — T-[10-CHAR-HASH]
 */
function generateTicketSerial(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = crypto.randomBytes(10);
  let result = 'T-';
  for (let i = 0; i < 10; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

/**
 * joinRaffle — HTTPS Callable Function
 * Purpose: Allows authenticated users to purchase raffle tickets.
 * Params:
 *   - raffleId: string
 *   - quantity: number
 * Returns: { success: boolean, purchasedCount: number }
 */
export const joinRaffle = onCall(async (request) => {
  // 1. Authenticate caller strictly
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  }

  const { raffleId, quantity, crewId: _crewId } = request.data || {};

  // 2. Validate input parameters
  if (typeof raffleId !== 'string' || !raffleId) {
    throw new HttpsError('invalid-argument', 'A valid raffleId is required.');
  }

  // Upper bound keeps one purchase well inside Firestore's 500-write transaction limit
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0 || quantity > 100) {
    throw new HttpsError('invalid-argument', 'Quantity must be a whole number from 1 to 100.');
  }

  const uid = request.auth.uid;
  const db = admin.firestore();

  // 3. Retrieve and inspect the target raffle document (support both public & clan collections)
  let raffleRef: admin.firestore.DocumentReference | null = null;
  let raffleSnap: admin.firestore.DocumentSnapshot | null = null;
  let isClan = false;
  let isCrew = false;

  // Public first, then the two walled gardens (clan drums, crew monthly drums)
  raffleRef = db.collection('raffles').doc(raffleId);
  raffleSnap = await raffleRef.get();
  if (!raffleSnap.exists) {
    raffleRef = db.collection('clan_raffles').doc(raffleId);
    raffleSnap = await raffleRef.get();
    isClan = raffleSnap.exists;
  }
  if (!raffleSnap.exists) {
    raffleRef = db.collection('crew_raffles').doc(raffleId);
    raffleSnap = await raffleRef.get();
    isCrew = true;
  }

  if (!raffleRef || !raffleSnap || !raffleSnap.exists) {
    throw new HttpsError('not-found', 'Raffle document not found.');
  }

  const raffleData = raffleSnap.data()!;
  const { status, type } = raffleData;
  const currentTicketCount = raffleData.ticket_count || raffleData.ticketCount || 0;

  // Walled drums (clan, crew) use ACTIVE instead of TURNING
  const expectedStatus = isClan || isCrew ? 'ACTIVE' : 'TURNING';
  if (status !== expectedStatus) {
    throw new HttpsError('failed-precondition', `This raffle is ${status.toLowerCase()} and write-locked or closed.`);
  }

  // 4. Enforce DAILY_CAPPED cap — total drum floor of 100 tickets max (Equal Dignity Law)
  if (type === 'DAILY_CAPPED' || type === 'CAPPED') {
    if (currentTicketCount + quantity > 100) {
      throw new HttpsError('resource-exhausted', 'DAILY_CAPPED drum limit (100) exceeded.');
    }
  }

  // 5. Retrieve user profile and verify liquidity
  const userRef = db.collection('users').doc(uid);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError('not-found', 'User profile document not found.');
  }

  const userData = userSnap.data()!;

  // Ban gate — checks both isBanned and config/platform.banned_uids.
  await assertNotBanned(db, uid, userData);

  // Security Gate: Verify candidate is docking in the target clan
  if (isClan) {
    const userClanId = userData.clan_id || '';
    const raffleClanId = raffleData.clan_id || '';
    if (!userClanId || userClanId !== raffleClanId) {
      throw new HttpsError('permission-denied', 'MEMBER_GATEPLAY_FAILURE: Caller does not belong to target alliance.');
    }
    // Royalty drums are royalty-only to join as well as to seed
    if (raffleData.mirror_type === 'ROYALTY_ALLIANCE_DRUM' && !isRoyaltyMember(userData)) {
      throw new HttpsError('permission-denied', 'Royalty drums are for royalty only (Bannerman, Knight, Mod, Admin, Founder).');
    }
  }
  // Crew monthly drums are private to the crew that seeded them
  if (isCrew && (!userData.crew_id || userData.crew_id !== raffleData.crew_id)) {
    throw new HttpsError('permission-denied', 'This drum is private to its crew.');
  }

  // Balance check, cap check, debounce and debit all happen inside ONE
  // transaction: checks done outside it could pass for two concurrent calls
  // (different raffles, or a capped drum) and overdraw the wallet / overfill.
  const PURCHASE_DEBOUNCE_MS = 5000;
  const lockRef = raffleRef.collection('purchase_locks').doc(uid);
  const serials: string[] = [];
  const liveRaffleRef = raffleRef;

  await db.runTransaction(async (txn) => {
    const [freshUser, freshRaffle, lockSnap] = await Promise.all([
      txn.get(userRef), txn.get(liveRaffleRef), txn.get(lockRef)
    ]);
    const live = freshRaffle.data() || {};
    if (live.status !== expectedStatus) {
      throw new HttpsError('failed-precondition', 'This raffle is closed.');
    }
    const livePrice = Number(live.price);
    if (!Number.isInteger(livePrice) || livePrice < 1) {
      throw new HttpsError('failed-precondition', 'This raffle has an invalid ticket price.');
    }
    const liveCount = live.ticket_count || live.ticketCount || 0;
    if ((type === 'DAILY_CAPPED' || type === 'CAPPED') && liveCount + quantity > 100) {
      throw new HttpsError('resource-exhausted', 'DAILY_CAPPED drum limit (100) exceeded.');
    }
    const totalCost = livePrice * quantity;
    if ((freshUser.data()?.wallet_balance || 0) < totalCost) {
      throw new HttpsError('failed-precondition', 'Insufficient wallet balance for purchase.');
    }
    // Short double-submit debounce, NOT a one-ticket cap (multiple tickets are canon)
    const lastAttempt = lockSnap.exists ? (lockSnap.data()?.last_attempt_at || 0) : 0;
    if (Date.now() - lastAttempt < PURCHASE_DEBOUNCE_MS) {
      throw new HttpsError(
        'already-exists',
        'DUPLICATE_SUBMISSION: A purchase for this raffle was just submitted. Please wait a moment and try again.'
      );
    }

    txn.set(lockRef, { last_attempt_at: Date.now() });
    txn.update(userRef, {
      wallet_balance: FieldValue.increment(-totalCost),
      // Daily Vanguard stake: private halls (clan + crew drums) 1:1, public 0.5
      ...stakeFields(freshUser.data() || {}, totalCost, isClan || isCrew ? ALLIANCE_STAKE_WEIGHT : PUBLIC_STAKE_WEIGHT, Date.now())
    });
    for (let i = 0; i < quantity; i++) {
      const ticketSerial = generateTicketSerial();
      serials.push(ticketSerial);
      txn.set(liveRaffleRef.collection('tickets').doc(), {
        uid,
        serial: ticketSerial,
        purchased_at: Date.now(),
        status: 'ACTIVE',
        timestamp: FieldValue.serverTimestamp()
      });
    }
    txn.update(liveRaffleRef, {
      ticket_count: FieldValue.increment(quantity),
      ticketCount: FieldValue.increment(quantity),
      pot: FieldValue.increment(totalCost),
      pool: FieldValue.increment(totalCost),
      // First purchase by this member (no lock yet) adds a head to the Members count
      ...(lockSnap.exists ? {} : { memberCount: FieldValue.increment(1) })
    });
    txn.set(userRef.collection('transactions').doc(), {
      timestamp: FieldValue.serverTimestamp(),
      type: 'RAFFLE_JOIN',
      delta: -totalCost,
      message: `RAFFLE_JOIN: Purchased ${quantity} tickets for raffle ${raffleId}`,
      ledger_impact: 'WALLET',
      settled: true
    });
  });

  return { success: true, purchasedCount: quantity, serials };
});
