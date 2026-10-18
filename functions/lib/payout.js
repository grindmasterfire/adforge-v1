"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executePayout = void 0;
const https_1 = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const payoutDestination_1 = require("./payoutDestination");
const raffleBanCheck_1 = require("./raffleBanCheck");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const PAYOUT_MIN = 5000;
const BOUNTY_THRESHOLD = 5000; // recruit's lifetime cashouts that trigger the referral bounty
const BOUNTY_COINS = 1000; // paid to the recruit AND the referrer, once
/**
 * executePayout — HTTPS Callable
 * Debits the wallet and queues a payout_requests doc for the operator to pay.
 * - One payout account (PayPal email, Venmo, Cash App, Google Play email) can
 *   belong to only one AdForge account (payout_destinations), so one person
 *   can't cash out a farm of accounts.
 * - Paid in exact cents (1,000 coins = $1.00): coinAmount must be a multiple
 *   of 10 so no coin is debited without being paid.
 * - Referral bounty (canon): when a recruit's lifetime cashouts first reach
 *   5,000 coins, the recruit and their referrer each get 1,000 coins.
 * Params: { method, coinAmount, destination }
 */
exports.executePayout = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const uid = request.auth.uid;
    const { method, coinAmount, destination } = request.data || {};
    if (typeof method !== 'string' || !payoutDestination_1.PAYOUT_METHODS.includes(method)) {
        throw new https_1.HttpsError('invalid-argument', 'A valid payout method is required.');
    }
    if (typeof coinAmount !== 'number' || !Number.isInteger(coinAmount) || coinAmount < PAYOUT_MIN || coinAmount % 10 !== 0) {
        throw new https_1.HttpsError('invalid-argument', `Payouts start at ${PAYOUT_MIN.toLocaleString()} coins, in steps of 10.`);
    }
    const normalized = (0, payoutDestination_1.normalizeDestination)(method, destination);
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    const [configSnap, userSnap] = await Promise.all([db.collection('config').doc('platform').get(), userRef.get()]);
    if (!userSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Acolyte user document not found.');
    }
    await (0, raffleBanCheck_1.assertNotBanned)(db, uid, userSnap.data());
    // Construction Phase Lock — no account is exempt
    if (configSnap.data()?.construction_phase === true) {
        throw new https_1.HttpsError('failed-precondition', 'CONSTRUCTION_PHASE_ACTIVE — redemption not yet available');
    }
    const usdCents = coinAmount / 10; // 1,000 coins = 100 cents
    const payoutCents = method === 'GOOGLE_PLAY' ? Math.floor(usdCents * 1.10) : usdCents;
    const destRef = db.collection('payout_destinations').doc((0, payoutDestination_1.destinationKey)(method, normalized));
    const requestRef = db.collection('payout_requests').doc();
    try {
        const bountyPaid = await db.runTransaction(async (tx) => {
            const [fresh, destSnap] = await Promise.all([tx.get(userRef), tx.get(destRef)]);
            const user = fresh.data() || {};
            if ((user.wallet_balance || 0) < coinAmount) {
                throw new https_1.HttpsError('failed-precondition', 'PROTOCOL_VIOLATION: INSUFFICIENT_LIQUIDITY');
            }
            if (destSnap.exists && destSnap.data()?.uid !== uid) {
                throw new https_1.HttpsError('already-exists', 'This payout account is already linked to another AdForge account.');
            }
            const referrerUid = user.referred_by || '';
            const referrerSnap = referrerUid ? await tx.get(db.collection('users').doc(referrerUid)) : null;
            if (!destSnap.exists) {
                tx.set(destRef, { uid, method, created_at: firestore_1.FieldValue.serverTimestamp() });
            }
            const before = Math.floor(user.cashed_out_total || 0);
            const crossesBounty = before < BOUNTY_THRESHOLD && before + coinAmount >= BOUNTY_THRESHOLD
                && !user.bounty_claimed && !!referrerSnap?.exists;
            tx.update(userRef, {
                wallet_balance: firestore_1.FieldValue.increment(-coinAmount + (crossesBounty ? BOUNTY_COINS : 0)),
                cashed_out_total: firestore_1.FieldValue.increment(coinAmount),
                ...(crossesBounty ? { bounty_claimed: true } : {})
            });
            tx.set(requestRef, {
                uid, method, destination: normalized, coins: coinAmount, payout_cents: payoutCents,
                status: 'PENDING', created_at: firestore_1.FieldValue.serverTimestamp()
            });
            tx.set(userRef.collection('transactions').doc(), {
                timestamp: firestore_1.FieldValue.serverTimestamp(),
                type: 'PAYOUT',
                delta: -coinAmount,
                usdValue: payoutCents / 100,
                method,
                request_id: requestRef.id,
                message: 'PAYOUT INITIATED — PENDING EXTERNAL PROCESSING',
                ledger_impact: 'WALLET',
                settled: true
            });
            if (crossesBounty && referrerSnap) {
                const bountyEntry = {
                    timestamp: firestore_1.FieldValue.serverTimestamp(), type: 'REFERRAL_BOUNTY', delta: BOUNTY_COINS,
                    ledger_impact: 'WALLET', settled: true, message: 'BOUNTY ACTIVATED: RECRUIT CASHED OUT 5,000 COINS'
                };
                tx.set(userRef.collection('transactions').doc(), bountyEntry);
                tx.update(referrerSnap.ref, { wallet_balance: firestore_1.FieldValue.increment(BOUNTY_COINS) });
                tx.set(referrerSnap.ref.collection('transactions').doc(), bountyEntry);
            }
            return crossesBounty;
        });
        return { success: true, requestId: requestRef.id, bountyPaid };
    }
    catch (error) {
        if (error instanceof https_1.HttpsError)
            throw error;
        logger.error('Payout transaction failed:', error);
        throw new https_1.HttpsError('internal', 'An internal error occurred during payout.');
    }
});
//# sourceMappingURL=payout.js.map