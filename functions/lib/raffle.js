"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinRaffle = void 0;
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
 * joinRaffle — HTTPS Callable Function
 * Purpose: Allows authenticated users to purchase raffle tickets.
 * Params:
 *   - raffleId: string
 *   - quantity: number
 * Returns: { success: boolean, purchasedCount: number }
 */
exports.joinRaffle = functions.https.onCall(async (data, context) => {
    // 1. Authenticate caller strictly
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { raffleId, quantity, crewId } = data || {};
    // 2. Validate input parameters
    if (typeof raffleId !== 'string' || !raffleId) {
        throw new functions.https.HttpsError('invalid-argument', 'A valid raffleId is required.');
    }
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0) {
        throw new functions.https.HttpsError('invalid-argument', 'Quantity must be a positive integer.');
    }
    const uid = context.auth.uid;
    const db = admin.firestore();
    // 3. Retrieve and inspect the target raffle document (support both public & clan collections)
    let raffleRef = null;
    let raffleSnap = null;
    let isClan = false;
    raffleRef = db.collection('raffles').doc(raffleId);
    raffleSnap = await raffleRef.get();
    if (!raffleSnap.exists) {
        raffleRef = db.collection('clan_raffles').doc(raffleId);
        raffleSnap = await raffleRef.get();
        isClan = true;
    }
    if (!raffleRef || !raffleSnap || !raffleSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Raffle document not found.');
    }
    const raffleData = raffleSnap.data();
    const { status, price, type } = raffleData;
    const currentTicketCount = raffleData.ticket_count || raffleData.ticketCount || 0;
    // In clan raffles, status is ACTIVE instead of TURNING
    const expectedStatus = isClan ? 'ACTIVE' : 'TURNING';
    if (status !== expectedStatus) {
        throw new functions.https.HttpsError('failed-precondition', `This raffle is ${status.toLowerCase()} and write-locked or closed.`);
    }
    // 4. Enforce DAILY_CAPPED cap — total drum floor of 100 tickets max (Equal Dignity Law)
    if (type === 'DAILY_CAPPED' || type === 'CAPPED') {
        if (currentTicketCount + quantity > 100) {
            throw new functions.https.HttpsError('resource-exhausted', 'DAILY_CAPPED drum limit (100) exceeded.');
        }
    }
    // 5. Retrieve user profile and verify liquidity
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'User profile document not found.');
    }
    const userData = userSnap.data();
    // Security Gate: Verify candidate is docking in the target clan
    if (isClan) {
        const userClanId = userData.clan_id || '';
        const raffleClanId = raffleData.clan_id || '';
        if (!userClanId || userClanId !== raffleClanId) {
            throw new functions.https.HttpsError('permission-denied', 'MEMBER_GATEPLAY_FAILURE: Caller does not belong to target alliance.');
        }
    }
    const walletBalance = userData.wallet_balance || 0;
    const totalCost = Math.floor(price * quantity);
    if (walletBalance < totalCost) {
        throw new functions.https.HttpsError('failed-precondition', 'Insufficient wallet balance for purchase.');
    }
    // 6. Commit atomic writeBatch
    const batch = db.batch();
    // Deduct balance from user profile (Math.floor only)
    batch.update(userRef, {
        wallet_balance: admin.firestore.FieldValue.increment(-totalCost)
    });
    // Write each individual ticket document to the subcollection
    for (let i = 0; i < quantity; i++) {
        const ticketId = raffleRef.collection('tickets').doc().id;
        const ticketSerial = generateTicketSerial();
        batch.set(raffleRef.collection('tickets').doc(ticketId), {
            uid,
            serial: ticketSerial,
            purchased_at: Date.now(),
            status: 'ACTIVE',
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
    }
    // Increment ticket count & pool value on target raffle document
    batch.update(raffleRef, {
        ticket_count: admin.firestore.FieldValue.increment(quantity),
        ticketCount: admin.firestore.FieldValue.increment(quantity),
        pot: admin.firestore.FieldValue.increment(totalCost),
        pool: admin.firestore.FieldValue.increment(totalCost)
    });
    // Append new ledger receipt of the purchase to the user's ledger
    const transactionRef = userRef.collection('transactions').doc();
    batch.set(transactionRef, {
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        type: 'RAFFLE_JOIN',
        delta: -totalCost,
        message: `RAFFLE_JOIN: Purchased ${quantity} tickets for raffle ${raffleId}`,
        ledger_impact: 'WALLET',
        settled: true
    });
    await batch.commit();
    return { success: true, purchasedCount: quantity };
});
//# sourceMappingURL=raffle.js.map