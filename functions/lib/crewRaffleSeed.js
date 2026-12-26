"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedCrewRaffle = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const crypto = require("crypto");
const raffleLimits_1 = require("./raffleLimits");
const raffleBanCheck_1 = require("./raffleBanCheck");
const stakePoints_1 = require("./stakePoints");
const royalty_1 = require("./royalty");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const MONTH_MS = 31 * 24 * 60 * 60 * 1000;
// Same T- serial format as every other drum's tickets
function generateTicketSerial() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const bytes = crypto.randomBytes(10);
    let result = 'T-';
    for (let i = 0; i < 10; i++)
        result += chars[bytes[i] % chars.length];
    return result;
}
/**
 * seedCrewRaffle
 * The crew's private 31-day drum. Royalty seeds it; any member of the same
 * crew can buy in via joinRaffle. Lives in crew_raffles so rules can wall it
 * off to that crew (public raffles are readable by everyone).
 */
exports.seedCrewRaffle = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { name, price, stake } = request.data || {};
    if (typeof name !== 'string' || !name.trim() || name.length > 60) {
        throw new https_1.HttpsError('invalid-argument', 'A drum name of 1-60 characters is required.');
    }
    // Crew drums follow the standard 1-1,000 rule
    (0, raffleLimits_1.assertSeedLimits)(price, stake);
    // The seeder buys stake / price tickets — as many as the stake covers.
    // The client sends stake = ticket count x price, so this divides out exactly.
    const ticketCount = Math.floor(stake / price);
    // Firestore transactions cap at 500 writes; the seed already uses 4, so
    // cap the ticket batch well inside the limit.
    const MAX_SEED_TICKETS = 400;
    if (ticketCount < 1 || ticketCount > MAX_SEED_TICKETS) {
        throw new https_1.HttpsError('invalid-argument', `Ticket count must be between 1 and ${MAX_SEED_TICKETS}.`);
    }
    const uid = request.auth.uid;
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new https_1.HttpsError('not-found', 'User profile document not found.');
    }
    const userData = userSnap.data();
    await (0, raffleBanCheck_1.assertNotBanned)(db, uid, userData);
    // Crew comes from the server profile, never from the request
    const crewId = userData.crew_id;
    if (!crewId) {
        throw new https_1.HttpsError('failed-precondition', 'You must belong to a crew to seed its monthly drum.');
    }
    if (!(0, royalty_1.isRoyaltyMember)(userData)) {
        throw new https_1.HttpsError('permission-denied', 'Only crew royalty (Bannerman, Knight, Mod, Admin, Founder) can seed the monthly drum.');
    }
    const nowMs = Date.now();
    const endTimeMs = nowMs + MONTH_MS;
    const raffleRef = db.collection('crew_raffles').doc();
    // Balance re-check + debit + drum creation in one transaction
    await db.runTransaction(async (txn) => {
        const freshUser = (await txn.get(userRef)).data() || {};
        const freshBalance = freshUser.wallet_balance || 0;
        if (freshBalance < stake) {
            throw new https_1.HttpsError('failed-precondition', 'Insufficient wallet balance for seeding.');
        }
        txn.update(userRef, {
            wallet_balance: firestore_1.FieldValue.increment(-stake),
            // Crew drums are a private hall: full-weight Vanguard stake
            ...(0, stakePoints_1.stakeFields)(freshUser, stake, stakePoints_1.ALLIANCE_STAKE_WEIGHT, Date.now())
        });
        txn.set(raffleRef, {
            name: name.trim(),
            price,
            type: 'PRIVATE_MONTHLY',
            status: 'ACTIVE',
            seeder_uid: uid,
            crew_id: crewId,
            created_at: nowMs,
            end_time: endTimeMs,
            expiry: endTimeMs,
            pot: stake,
            pool: stake,
            ticket_count: ticketCount,
            ticketCount: ticketCount,
            memberCount: 1
        });
        // Seeder counts as member #1 (the lock stops a recount in joinRaffle)
        txn.set(raffleRef.collection('purchase_locks').doc(uid), { last_attempt_at: 0 });
        // Write the seeder's tickets — one document per ticket bought
        for (let i = 0; i < ticketCount; i++) {
            txn.set(raffleRef.collection('tickets').doc(), {
                uid,
                serial: generateTicketSerial(),
                purchased_at: nowMs,
                status: 'ACTIVE',
                timestamp: firestore_1.FieldValue.serverTimestamp()
            });
        }
        txn.set(userRef.collection('transactions').doc(), {
            timestamp: firestore_1.FieldValue.serverTimestamp(),
            type: 'RAFFLE_SEED',
            delta: -stake,
            message: `RAFFLE_SEED: Seeded crew monthly drum "${name.trim()}" with ${ticketCount} ticket(s) for ${stake} stake`,
            ledger_impact: 'WALLET',
            settled: true
        });
    });
    return { success: true, raffleId: raffleRef.id };
});
//# sourceMappingURL=crewRaffleSeed.js.map