"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executePayout = void 0;
const https_1 = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * @@docblock
 * executePayout — HTTPS Callable Function
 * Purpose: Allows an authenticated acolyte to initiate a secure payout/extraction.
 * Server-side checks:
 *   - Authenticated caller (request.auth required)
 *   - coinAmount >= 5000 (PAYOUT_MIN)
 *   - User's actual wallet_balance in Firestore >= coinAmount
 * Params:
 *   - method (string): paypal, venmo, cashapp, googleplay
 *   - coinAmount (number): amount of coins to extract
 * Returns: { success: boolean }
 */
exports.executePayout = (0, https_1.onCall)(async (request) => {
    // 1. Authenticate caller strictly
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const uid = request.auth.uid;
    const { method, coinAmount } = request.data || {};
    // 2. Validate input parameters
    const PAYOUT_METHODS = ['PAYPAL', 'VENMO', 'CASHAPP', 'GOOGLE_PLAY'];
    if (typeof method !== 'string' || !PAYOUT_METHODS.includes(method)) {
        throw new https_1.HttpsError('invalid-argument', 'A valid payout method is required.');
    }
    if (typeof coinAmount !== 'number' || !Number.isInteger(coinAmount)) {
        throw new https_1.HttpsError('invalid-argument', 'Coin amount must be a whole number.');
    }
    // 3. Enforce payout threshold (5000 minimum)
    const PAYOUT_MIN = 5000;
    if (coinAmount < PAYOUT_MIN) {
        throw new https_1.HttpsError('failed-precondition', `PROTOCOL_VIOLATION: COIN_AMOUNT_BELOW_MIN (${coinAmount}/${PAYOUT_MIN})`);
    }
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    // Fetch config and user concurrently for fast retrieval
    const [configSnap, userSnap] = await Promise.all([
        db.collection('config').doc('platform').get(),
        db.collection('users').doc(uid).get()
    ]);
    if (!userSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Acolyte user document not found.');
    }
    const userData = userSnap.data();
    const currentBalance = userData.wallet_balance || 0;
    // Construction Phase Lock — Play Store compliance, Sprint 12 Day 2.
    const constructionPhase = configSnap.exists ? configSnap.data()?.construction_phase === true : false;
    // No account is exempt: the lock applies to every user while construction_phase is on.
    if (constructionPhase) {
        throw new https_1.HttpsError('failed-precondition', 'CONSTRUCTION_PHASE_ACTIVE — redemption not yet available');
    }
    // 5. Enforce sufficient funds check server-side
    if (currentBalance < coinAmount) {
        throw new https_1.HttpsError('failed-precondition', `PROTOCOL_VIOLATION: INSUFFICIENT_LIQUIDITY (Balance: ${currentBalance}, Requested: ${coinAmount})`);
    }
    // Calculate USD Value based on fixed coin conversion rate (1000 coins = $1.00 USD)
    const COIN_VAL = 1000;
    const usdAmountBase = Math.floor(coinAmount / COIN_VAL);
    let usdAmount = usdAmountBase;
    if (method === 'GOOGLE_PLAY') {
        usdAmount = Math.floor(usdAmountBase * 1.10);
    }
    try {
        // 6. One transaction: re-read the balance and debit atomically, so two
        // concurrent payout requests can't both pass the funds check.
        await db.runTransaction(async (batch) => {
            const freshBalance = (await batch.get(userRef)).data()?.wallet_balance || 0;
            if (freshBalance < coinAmount) {
                throw new https_1.HttpsError('failed-precondition', 'PROTOCOL_VIOLATION: INSUFFICIENT_LIQUIDITY');
            }
            // Decrement wallet_balance by coinAmount
            batch.update(userRef, {
                wallet_balance: admin.firestore.FieldValue.increment(-coinAmount)
            });
            // Write a PAYOUT transaction to /users/{uid}/transactions
            const txRef = userRef.collection('transactions').doc();
            batch.set(txRef, {
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                type: 'PAYOUT',
                delta: -coinAmount,
                usdValue: usdAmount,
                method,
                message: 'PAYOUT INITIATED — PENDING EXTERNAL PROCESSING',
                ledger_impact: 'WALLET',
                settled: true
            });
        });
        return {
            success: true
        };
    }
    catch (error) {
        if (error instanceof https_1.HttpsError)
            throw error; // e.g. funds re-check failed in the transaction
        logger.error('Error updating ledger balance during payout extraction:', error);
        throw new https_1.HttpsError('internal', 'An internal error occurred during ledger balance update.');
    }
});
//# sourceMappingURL=payout.js.map