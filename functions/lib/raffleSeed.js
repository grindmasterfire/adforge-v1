"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedRaffle = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const crypto = require("crypto");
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
exports.seedRaffle = functions.https.onCall(async (data, context) => {
    // 1. Authenticate caller strictly
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { name, price, type, stake, crewId } = data || {};
    // 2. Validate input parameters
    if (typeof name !== 'string' || !name.trim()) {
        throw new functions.https.HttpsError('invalid-argument', 'A valid name is required.');
    }
    if (typeof price !== 'number' || price <= 0) {
        throw new functions.https.HttpsError('invalid-argument', 'Price must be greater than zero.');
    }
    const maxPrice = 1000;
    // Canon: ticket price limit
    if (price > maxPrice) {
        throw new functions.https.HttpsError('invalid-argument', `Ticket price cannot exceed ${maxPrice} coins.`);
    }
    if (typeof type !== 'string' || !type) {
        throw new functions.https.HttpsError('invalid-argument', 'Raffle type is required.');
    }
    if (typeof stake !== 'number' || stake <= 0) {
        throw new functions.https.HttpsError('invalid-argument', 'Stake must be greater than zero.');
    }
    const uid = context.auth.uid;
    const db = admin.firestore();
    // 3. Verify user has enough balance to cover the seeding stake
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'User profile document not found.');
    }
    const userData = userSnap.data();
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
            throw new functions.https.HttpsError('permission-denied', 'SEED_BLOCKED: crew private monthly requires Modmin or Bannerman rank');
        }
    }
    const walletBalance = userData.wallet_balance || 0;
    const floorStake = Math.floor(stake);
    if (walletBalance < floorStake) {
        throw new functions.https.HttpsError('failed-precondition', 'Insufficient wallet balance for seeding.');
    }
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
    // 5. Commit atomic writeBatch for the seeding transaction
    const batch = db.batch();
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
    await batch.commit();
    return { success: true, raffleId: newRaffleId };
});
//# sourceMappingURL=raffleSeed.js.map