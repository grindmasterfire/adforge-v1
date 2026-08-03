"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedClanRaffle = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const crypto = require("crypto");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
function generateTicketSerial() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const bytes = crypto.randomBytes(10);
    let result = 'T-';
    for (let i = 0; i < 10; i++) {
        result += chars[bytes[i] % chars.length];
    }
    return result;
}
function generateRaffleId() {
    const now = new Date();
    const dateStr = now.toISOString().replace(/[-T:]/g, '').slice(0, 12);
    const hash = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `ADF-CR-${dateStr}-${hash}`;
}
exports.seedClanRaffle = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { name, price, type, stake } = data || {};
    if (typeof name !== 'string' || !name.trim()) {
        throw new functions.https.HttpsError('invalid-argument', 'A valid name is required.');
    }
    if (typeof price !== 'number' || price < 1 || price > 1000) {
        throw new functions.https.HttpsError('invalid-argument', 'Price must be between 1 and 1,000 coins.');
    }
    const validTypes = ['COMMON_ALLIANCE_DRUM', 'ROYALTY_ALLIANCE_DRUM', 'CAPPED', 'DAILY', 'WEEKLY', 'MEGA_21'];
    if (typeof type !== 'string' || !validTypes.includes(type)) {
        throw new functions.https.HttpsError('invalid-argument', 'Invalid raffle type.');
    }
    if (typeof stake !== 'number' || stake <= 0) {
        throw new functions.https.HttpsError('invalid-argument', 'Stake must be greater than zero.');
    }
    const uid = context.auth.uid;
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'User profile document not found.');
    }
    const userData = userSnap.data();
    const clanId = userData.clan_id;
    if (!clanId) {
        throw new functions.https.HttpsError('failed-precondition', 'MEMBER_GATEPLAY_FAILURE: You do not belong to any alliance.');
    }
    if (type === 'ROYALTY_ALLIANCE_DRUM') {
        const isKnight = !!userData.isKnight;
        const isBannerman = !!userData.isBannerman;
        if (!isKnight && !isBannerman) {
            throw new functions.https.HttpsError('permission-denied', 'VANGUARD_RESTRICTION: Royalty drums require Vanguard status (Knight or Bannerman).');
        }
    }
    const walletBalance = userData.wallet_balance || 0;
    const floorStake = Math.floor(stake);
    if (walletBalance < floorStake) {
        throw new functions.https.HttpsError('failed-precondition', 'Insufficient wallet balance for seeding.');
    }
    let durationMs = 24 * 60 * 60 * 1000;
    if (type === 'COMMON_ALLIANCE_DRUM' || type === 'ROYALTY_ALLIANCE_DRUM') {
        durationMs = 31 * 24 * 60 * 60 * 1000; // 744 hours
    }
    else if (type === 'WEEKLY') {
        durationMs = 7 * 24 * 60 * 60 * 1000;
    }
    else if (type === 'MEGA_21') {
        durationMs = 21 * 24 * 60 * 60 * 1000;
    }
    const nowMs = Date.now();
    const endTimeMs = nowMs + durationMs;
    const newRaffleId = generateRaffleId();
    const raffleRef = db.collection('clan_raffles').doc(newRaffleId);
    const batch = db.batch();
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
    await batch.commit();
    return { success: true, raffleId: newRaffleId };
});
//# sourceMappingURL=clanRaffle.js.map