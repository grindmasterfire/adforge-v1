import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import * as crypto from 'crypto';
import { assertNotBanned } from './raffleBanCheck';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

function generateTicketSerial(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = crypto.randomBytes(10);
  let result = 'T-';
  for (let i = 0; i < 10; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

function generateRaffleId(): string {
  const now = new Date();
  const dateStr = now.toISOString().replace(/[-T:]/g, '').slice(0, 12);
  const hash = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ADF-CR-${dateStr}-${hash}`;
}

export const seedClanRaffle = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  }

  const { name, price, type, stake } = request.data || {};

  if (typeof name !== 'string' || !name.trim()) {
    throw new HttpsError('invalid-argument', 'A valid name is required.');
  }

  // Whole coins only: a fractional price floors to a 0-coin ticket in joinRaffle
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 1 || price > 1000) {
    throw new HttpsError('invalid-argument', 'Price must be between 1 and 1,000 coins.');
  }

  const validTypes = ['COMMON_ALLIANCE_DRUM', 'ROYALTY_ALLIANCE_DRUM', 'CAPPED', 'DAILY', 'WEEKLY', 'MEGA_21'];
  if (typeof type !== 'string' || !validTypes.includes(type)) {
    throw new HttpsError('invalid-argument', 'Invalid raffle type.');
  }

  // Minimum seed floor — new policy (bootstrap phase), matches the $1 = 1000 coins
  // conversion already used elsewhere (payout.ts's COIN_VAL). Same floor as seedRaffle.
  const MIN_SEED_STAKE = 1000;
  if (typeof stake !== 'number' || !Number.isInteger(stake) || stake < MIN_SEED_STAKE) {
    throw new HttpsError('invalid-argument', `Stake must be at least ${MIN_SEED_STAKE} coins.`);
  }

  const uid = request.auth.uid;
  const db = admin.firestore();

  const userRef = db.collection('users').doc(uid);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError('not-found', 'User profile document not found.');
  }

  const userData = userSnap.data()!;

  // Ban gate — checks both isBanned and config/platform.banned_uids.
  await assertNotBanned(db, uid, userData);

  const clanId = userData.clan_id;

  if (!clanId) {
    throw new HttpsError('failed-precondition', 'MEMBER_GATEPLAY_FAILURE: You do not belong to any alliance.');
  }

  if (type === 'ROYALTY_ALLIANCE_DRUM') {
    const isKnight = !!userData.isKnight;
    const isBannerman = !!userData.isBannerman;
    if (!isKnight && !isBannerman) {
      throw new HttpsError(
        'permission-denied',
        'VANGUARD_RESTRICTION: Royalty drums require Vanguard status (Knight or Bannerman).'
      );
    }
  }

  const floorStake = stake;

  let durationMs = 24 * 60 * 60 * 1000;
  if (type === 'COMMON_ALLIANCE_DRUM' || type === 'ROYALTY_ALLIANCE_DRUM') {
    durationMs = 31 * 24 * 60 * 60 * 1000; // 744 hours
  } else if (type === 'WEEKLY') {
    durationMs = 7 * 24 * 60 * 60 * 1000;
  } else if (type === 'MEGA_21') {
    durationMs = 21 * 24 * 60 * 60 * 1000;
  }

  const nowMs = Date.now();
  const endTimeMs = nowMs + durationMs;

  const newRaffleId = generateRaffleId();
  const raffleRef = db.collection('clan_raffles').doc(newRaffleId);

  // One transaction: re-check the balance and debit atomically, so two
  // concurrent seeds can't both pass the check and overdraw the wallet.
  await db.runTransaction(async (batch) => {
  const freshBalance = (await batch.get(userRef)).data()?.wallet_balance || 0;
  if (freshBalance < floorStake) {
    throw new HttpsError('failed-precondition', 'Insufficient wallet balance for seeding.');
  }
  batch.update(userRef, {
    wallet_balance: admin.firestore.FieldValue.increment(-floorStake)
  });

  batch.set(raffleRef, {
    name,
    price,
    type,
    status: 'ACTIVE',
    seeder_uid: uid,
    clan_id: clanId,
    created_at: nowMs,
    end_time: endTimeMs,
    expiry: endTimeMs,
    pot: floorStake,
    pool: floorStake,
    ticket_count: 1,
    ticketCount: 1,
    memberCount: 1,
    isRoyalty: type === 'ROYALTY_ALLIANCE_DRUM',
    mirror_type: type,
    is_alliance_exclusive: true
  });

  const ticketId = raffleRef.collection('tickets').doc().id;
  const ticketSerial = generateTicketSerial();
  batch.set(raffleRef.collection('tickets').doc(ticketId), {
    uid,
    serial: ticketSerial,
    purchased_at: nowMs,
    status: 'ACTIVE',
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  });

  const transactionRef = userRef.collection('transactions').doc();
  batch.set(transactionRef, {
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    type: 'RAFFLE_SEED',
    delta: -floorStake,
    message: `RAFFLE_SEED: Seeded alliance drum "${name}" with ${floorStake} stake`,
    ledger_impact: 'WALLET',
    settled: true
  });
  });

  return { success: true, raffleId: newRaffleId };
});
