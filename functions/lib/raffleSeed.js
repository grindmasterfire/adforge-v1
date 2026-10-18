"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedRaffle = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const crypto = require("crypto");
const raffleBanCheck_1 = require("./raffleBanCheck");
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
    // Whole coins only: a fractional price floors to a 0-coin ticket in joinRaffle
    if (typeof price !== 'number' || !Number.isInteger(price) || price < 1) {
        throw new https_1.HttpsError('invalid-argument', 'Price must be a whole number of coins (1 or more).');
    }
    const maxPrice = 1000;
    // Canon: ticket price limit
    if (price > maxPrice) {
        throw new https_1.HttpsError('invalid-argument', `Ticket price cannot exceed ${maxPrice} coins.`);
    }
    const SEEDABLE_TYPES = ['DAILY', 'DAILY_UNCAPPED', 'CAPPED', 'DAILY_CAPPED', 'WEEKLY', 'MEGA_21', 'MEGA', 'MEGA_UNCAPPED', 'PRIVATE_MONTHLY'];
    if (typeof type !== 'string' || !SEEDABLE_TYPES.includes(type)) {
        throw new https_1.HttpsError('invalid-argument', 'Unknown raffle type.');
    }
    // Minimum seed floor — new policy (bootstrap phase), matches the $1 = 1000 coins
    // conversion already used elsewhere (payout.ts's COIN_VAL).
    const MIN_SEED_STAKE = 1000;
    if (typeof stake !== 'number' || !Number.isInteger(stake) || stake < MIN_SEED_STAKE) {
        throw new https_1.HttpsError('invalid-argument', `Stake must be at least ${MIN_SEED_STAKE} coins.`);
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
    // Server-side rank weight validation using the canonical ROLE_WEIGHTS/RANK_WEIGHTS map
    const RANK_WEIGHTS = {
        'Founder': 100,
        'King': 100,
        'Sergeant': 90,
        'Admin': 80,
        'Mod': 70,
        'Knight': 60,
        'Bannerman': 50,
        'Acolyte': 10
    };
    const userRole = userData.role || 'Acolyte';
    let userWeight = RANK_WEIGHTS[userRole] || 10;
    if (userData.is_bannerman || userData.isBannerman) {
        if (userWeight < 50) {
            userWeight = 50;
        }
    }
    // Fallback/preserve existing behavior for global/public raffles if type is PRIVATE_MONTHLY
    if (type === 'PRIVATE_MONTHLY') {
        if (userWeight < 50) {
            throw new https_1.HttpsError('permission-denied', 'SEED_BLOCKED: crew private monthly requires Modmin or Bannerman rank');
        }
    }
    // A crew tag may only be the seeder's own crew
    if (crewId && crewId !== userData.crew_id) {
        throw new https_1.HttpsError('permission-denied', 'You can only seed raffles for your own crew.');
    }
    const floorStake = stake;
    // 4. Calculate raffle duration and end time based on tier type
    let durationMs = 24 * 60 * 60 * 1000; // default to 24h (DAILY, DAILY_UNCAPPED, CAPPED)
    if (type === 'WEEKLY') {
        durationMs = 7 * 24 * 60 * 60 * 1000;
    }
    else if (type === 'MEGA_21' || type === 'MEGA' || type === 'MEGA_UNCAPPED') {
        durationMs = 21 * 24 * 60 * 60 * 1000;
    }
    else if (type === 'PRIVATE_MONTHLY') {
        durationMs = 31 * 24 * 60 * 60 * 1000;
    }
    const nowMs = Date.now();
    const endTimeMs = nowMs + durationMs;
    const newRaffleId = generateRaffleId();
    const raffleRef = db.collection('raffles').doc(newRaffleId);
    // 5. One transaction: re-check the balance and debit atomically, so two
    // concurrent seeds can't both pass the check and overdraw the wallet.
    await db.runTransaction(async (batch) => {
        const freshBalance = (await batch.get(userRef)).data()?.wallet_balance || 0;
        if (freshBalance < floorStake) {
            throw new https_1.HttpsError('failed-precondition', 'Insufficient wallet balance for seeding.');
        }
        // Deduct stake from user profile
        batch.update(userRef, {
            wallet_balance: admin.firestore.FieldValue.increment(-floorStake)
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
            ticket_count: 1,
            ticketCount: 1, // Client support
            memberCount: 1 // Client support
        };
        if (crewId) {
            raffleDocData.crew_id = crewId;
        }
        batch.set(raffleRef, raffleDocData);
        // Write seeder's first ticket to raffle tickets subcollection
        const ticketId = raffleRef.collection('tickets').doc().id;
        const ticketSerial = generateTicketSerial();
        batch.set(raffleRef.collection('tickets').doc(ticketId), {
            uid,
            serial: ticketSerial,
            purchased_at: nowMs,
            status: 'ACTIVE',
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
        // Append seed transaction to user's ledger subcollection
        const transactionRef = userRef.collection('transactions').doc();
        batch.set(transactionRef, {
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            type: 'RAFFLE_SEED',
            delta: -floorStake,
            message: `RAFFLE_SEED: Seeded raffle drum "${name}" with ${floorStake} stake`,
            ledger_impact: 'WALLET',
            settled: true
        });
    });
    return { success: true, raffleId: newRaffleId };
});
//# sourceMappingURL=raffleSeed.js.map