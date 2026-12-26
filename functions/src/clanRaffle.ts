import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import { assertSeedLimits } from './raffleLimits';
import * as crypto from 'crypto';
import { assertNotBanned } from './raffleBanCheck';
import { stakeFields, ALLIANCE_STAKE_WEIGHT } from './stakePoints';
import { isRoyaltyMember } from './royalty';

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

  const validTypes = ['COMMON_ALLIANCE_DRUM', 'ROYALTY_ALLIANCE_DRUM', 'CAPPED', 'DAILY', 'WEEKLY', 'MEGA_21'];
  if (typeof type !== 'string' || !validTypes.includes(type)) {
    throw new HttpsError('invalid-argument', 'Invalid raffle type.');
  }

  // Same 1-1,000 bounds as public drums; Royalty drums get the higher
  // royalty ceiling (raffleLimits.ts)
  assertSeedLimits(price, stake, type === 'ROYALTY_ALLIANCE_DRUM');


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

  if (type === 'ROYALTY_ALLIANCE_DRUM' && !isRoyaltyMember(userData)) {
    throw new HttpsError(
      'permission-denied',
      'Royalty drums are for royalty only (Bannerman, Knight, Mod, Admin, Founder).'
    );
  }

  const floorStake = stake;

  // The seeder buys floorStake / price tickets — as many as the stake covers.
  // The client sends stake = ticket count x price, so this divides out exactly.
  const ticketCount = Math.floor(floorStake / price);
  // Firestore transactions cap at 500 writes; the seed already uses 4, so
  // cap the ticket batch well inside the limit.
  const MAX_SEED_TICKETS = 400;
  if (ticketCount < 1 || ticketCount > MAX_SEED_TICKETS) {
    throw new HttpsError('invalid-argument', `Ticket count must be between 1 and ${MAX_SEED_TICKETS}.`);
  }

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
  const freshUser = (await batch.get(userRef)).data() || {};
  const freshBalance = freshUser.wallet_balance || 0;
  if (freshBalance < floorStake) {
    throw new HttpsError('failed-precondition', 'Insufficient wallet balance for seeding.');
  }
  batch.update(userRef, {
    wallet_balance: FieldValue.increment(-floorStake),
    // Seeding is staking: counts toward today's Vanguard stake
    ...stakeFields(freshUser, floorStake, ALLIANCE_STAKE_WEIGHT, Date.now())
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
    ticket_count: ticketCount,
    ticketCount: ticketCount,
    memberCount: 1,
    isRoyalty: type === 'ROYALTY_ALLIANCE_DRUM',
    mirror_type: type,
    is_alliance_exclusive: true
  });

  // Seeder already counts as member #1; this lock tells joinRaffle not to count them again
  batch.set(raffleRef.collection('purchase_locks').doc(uid), { last_attempt_at: 0 });
  // Write the seeder's tickets — one document per ticket bought
  for (let i = 0; i < ticketCount; i++) {
    const ticketId = raffleRef.collection('tickets').doc().id;
    const ticketSerial = generateTicketSerial();
    batch.set(raffleRef.collection('tickets').doc(ticketId), {
      uid,
      serial: ticketSerial,
      purchased_at: nowMs,
      status: 'ACTIVE',
      timestamp: FieldValue.serverTimestamp()
    });
  }

  const transactionRef = userRef.collection('transactions').doc();
  batch.set(transactionRef, {
    timestamp: FieldValue.serverTimestamp(),
    type: 'RAFFLE_SEED',
    delta: -floorStake,
    message: `RAFFLE_SEED: Seeded alliance drum "${name}" with ${ticketCount} ticket(s) for ${floorStake} stake`,
    ledger_impact: 'WALLET',
    settled: true
  });
  });

  return { success: true, raffleId: newRaffleId };
});
