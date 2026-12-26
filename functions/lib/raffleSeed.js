"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedRaffle = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const raffleLimits_1 = require("./raffleLimits");
const crypto = require("crypto");
const raffleBanCheck_1 = require("./raffleBanCheck");
const stakePoints_1 = require("./stakePoints");
const SEED_DEBOUNCE_MS = 10000;
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * Generate a cryptographically secure 10-char ticket serial prefixed with "T-"
 * format: T- + 10 random uppercase alphanumeric chars
 * Canon Reference: Eternal ID Law — T-[10-CHAR-HASH]
 */
function generateTicketSerial() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const bytes = crypto.randomBytes(10);
    let result = 'T-';
    for (let i = 0; i < 10; i++) {
        result += chars[bytes[i] % chars.length];
    }
    return result;
}
/**
 * Generate a secure raffle drum ID
 * format: ADF-R-YYYYMMDDHHMM-[6-CHAR-HASH]
 * Canon Reference: Eternal ID Law — ADF-R-YYYYMMDDHHMM-[6-CHAR-HASH]
 */
function generateRaffleId() {
    const now = new Date();
    const dateStr = now.toISOString().replace(/[-T:]/g, '').slice(0, 12);
    const hash = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `ADF-R-${dateStr}-${hash}`;
}
/**
 * seedRaffle — HTTPS Callable Function
 * Purpose: Allows authenticated users to seed a new raffle drum.
 * Params:
 *   - name: string
 *   - price: number
 *   - type: string (RaffleType)
 *   - stake: number
 * Returns: { success: boolean, raffleId: string }
 */
exports.seedRaffle = (0, https_1.onCall)(async (request) => {
    // 1. Authenticate caller strictly
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { name, price, type, stake, crewId } = request.data || {};
    // 2. Validate input parameters
    if (typeof name !== 'string' || !name.trim()) {
        throw new https_1.HttpsError('invalid-argument', 'A valid name is required.');
    }
    // Price + stake bounds shared with seedClanRaffle (raffleLimits.ts)
    (0, raffleLimits_1.assertSeedLimits)(price, stake);
    const SEEDABLE_TYPES = ['DAILY', 'DAILY_UNCAPPED', 'CAPPED', 'DAILY_CAPPED', 'WEEKLY', 'MEGA_21', 'MEGA', 'MEGA_UNCAPPED'];
    if (typeof type !== 'string' || !SEEDABLE_TYPES.includes(type)) {
        throw new https_1.HttpsError('invalid-argument', 'Unknown raffle type.');
    }
    const uid = request.auth.uid;
    const db = admin.firestore();
    // 3. Verify user has enough balance to cover the seeding stake
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new https_1.HttpsError('not-found', 'User profile document not found.');
    }
    const userData = userSnap.data();
    // Ban gate — checks both isBanned and config/platform.banned_uids.
    await (0, raffleBanCheck_1.assertNotBanned)(db, uid, userData);
    // A crew tag may only be the seeder's own crew
    if (crewId && crewId !== userData.crew_id) {
        throw new https_1.HttpsError('permission-denied', 'You can only seed raffles for your own crew.');
    }
    const floorStake = stake;
    // The seeder buys floorStake / price tickets — as many as the stake covers.
    // The client sends stake = ticket count x price, so this divides out exactly.
    const ticketCount = Math.floor(floorStake / price);
    // Firestore transactions cap at 500 writes; the seed already uses 4, so
    // cap the ticket batch well inside the limit.
    const MAX_SEED_TICKETS = 400;
    if (ticketCount < 1 || ticketCount > MAX_SEED_TICKETS) {
        throw new https_1.HttpsError('invalid-argument', `Ticket count must be between 1 and ${MAX_SEED_TICKETS}.`);
    }
    // 4. Calculate raffle duration and end time based on tier type
    let durationMs = 24 * 60 * 60 * 1000; // default to 24h (DAILY, DAILY_UNCAPPED, CAPPED)
    if (type === 'WEEKLY') {
        durationMs = 7 * 24 * 60 * 60 * 1000;
    }
    else if (type === 'MEGA_21' || type === 'MEGA' || type === 'MEGA_UNCAPPED') {
        durationMs = 21 * 24 * 60 * 60 * 1000;
    }
    const nowMs = Date.now();
    const endTimeMs = nowMs + durationMs;
    const newRaffleId = generateRaffleId();
    const raffleRef = db.collection('raffles').doc(newRaffleId);
    // 5. One transaction: re-check the balance and debit atomically, so two
    // concurrent seeds can't both pass the check and overdraw the wallet.
    await db.runTransaction(async (batch) => {
        const freshUser = (await batch.get(userRef)).data() || {};
        const freshBalance = freshUser.wallet_balance || 0;
        if (freshBalance < floorStake) {
            throw new https_1.HttpsError('failed-precondition', 'Insufficient wallet balance for seeding.');
        }
        // A double-tapped START DRUM used to create two drums and charge twice
        if (Date.now() - (Number(freshUser.last_seed_at) || 0) < SEED_DEBOUNCE_MS) {
            throw new https_1.HttpsError('already-exists', 'DUPLICATE_SUBMISSION: a drum was just started. Wait a moment.');
        }
        // Deduct stake from user profile
        batch.update(userRef, {
            wallet_balance: firestore_1.FieldValue.increment(-floorStake),
            last_seed_at: Date.now(),
            // Seeding is staking: counts toward today's Vanguard stake
            ...(0, stakePoints_1.stakeFields)(freshUser, floorStake, stakePoints_1.PUBLIC_STAKE_WEIGHT, Date.now())
        });
        // Create new raffle document
        const raffleDocData = {
            name,
            price,
            type,
            status: 'TURNING',
            seeder_uid: uid,
            created_at: nowMs,
            end_time: endTimeMs,
            expiry: endTimeMs, // Client support
            pot: floorStake,
            pool: floorStake, // Client support
            ticket_count: ticketCount,
            ticketCount: ticketCount, // Client support
            memberCount: 1 // Client support
        };
        if (crewId) {
            raffleDocData.crew_id = crewId;
        }
        batch.set(raffleRef, raffleDocData);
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
                timestamp: firestore_1.FieldValue.serverTimestamp()
            });
        }
        // Append seed transaction to user's ledger subcollection
        const transactionRef = userRef.collection('transactions').doc();
        batch.set(transactionRef, {
            timestamp: firestore_1.FieldValue.serverTimestamp(),
            type: 'RAFFLE_SEED',
            delta: -floorStake,
            message: `RAFFLE_SEED: Seeded raffle drum "${name}" with ${ticketCount} ticket(s) for ${floorStake} stake`,
            ledger_impact: 'WALLET',
            settled: true
        });
    });
    return { success: true, raffleId: newRaffleId };
});
//# sourceMappingURL=raffleSeed.js.map