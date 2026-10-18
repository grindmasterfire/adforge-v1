"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.claimBounty = exports.registerReferral = void 0;
const https_1 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-functions/v2/firestore");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * @@docblock
 * registerReferral — HTTPS Callable Function
 * Purpose: Allows an authenticated acolyte to input a referrer's unique code to lock in mutual referral links.
 * Params:
 *   - referrerCode (string): The 8-character unique referral code of the inviter.
 * Context: Called during user onboarding or profile creation.
 * Returns: { success: boolean, referrerAlias: string }
 */
exports.registerReferral = (0, https_1.onCall)(async (request) => {
    // 1. Authenticate caller strictly
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { referrerCode } = request.data || {};
    // 2. Validate input parameters
    if (typeof referrerCode !== 'string' || !referrerCode) {
        throw new https_1.HttpsError('invalid-argument', 'A valid referrerCode is required.');
    }
    const uid = request.auth.uid;
    const db = admin.firestore();
    // 3. Prevent self-referral
    const currentUserRef = db.collection('users').doc(uid);
    const currentUserSnap = await currentUserRef.get();
    if (!currentUserSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Current user document not found.');
    }
    const currentUserData = currentUserSnap.data();
    if (currentUserData.referred_by) {
        throw new https_1.HttpsError('already-exists', 'User has already been referred by another acolyte.');
    }
    if (currentUserData.referral_code === referrerCode.toUpperCase()) {
        throw new https_1.HttpsError('invalid-argument', 'Acolytes cannot claim their own referral code.');
    }
    // 4. Query the referrer user by referral_code (Bug #46 Correction / Fix)
    // Simple equality query on dedicated "referral_code" field, keeping limit(1)
    const referrerQuery = await db.collection('users')
        .where('referral_code', '==', referrerCode.toUpperCase())
        .limit(1)
        .get();
    if (referrerQuery.empty) {
        throw new https_1.HttpsError('not-found', 'No acolyte found with that register code.');
    }
    const referrerDoc = referrerQuery.docs[0];
    const referrerUid = referrerDoc.id;
    const referrerData = referrerDoc.data();
    if (referrerUid === uid) {
        throw new https_1.HttpsError('invalid-argument', 'Acolytes cannot refer themselves.');
    }
    // 5. Atomic write batch to persist the referral node and credit ancestors by tier
    // Walk the referred_by chain up to 4 levels, collecting ancestors and canon points
    const tierPointsMap = { 0: 10, 1: 5, 2: 3, 3: 2 }; // Tier 1-4 canon points per recruit
    const ancestorChain = [];
    let currentUid = referrerUid;
    let tier = 0;
    // Stop at a cycle back to the caller — a loop would credit the caller's own account
    while (currentUid && currentUid !== uid && tier < 4) {
        ancestorChain.push({
            uid: currentUid,
            tier: tier + 1,
            points: tierPointsMap[tier]
        });
        try {
            const doc = await db.collection('users').doc(currentUid).get();
            currentUid = doc.data()?.referred_by;
        }
        catch {
            break;
        }
        tier++;
    }
    // Transaction, not batch: re-check referred_by so two concurrent claims (with
    // different codes) can't both credit an ancestor chain.
    await db.runTransaction(async (batch) => {
        const fresh = (await batch.get(currentUserRef)).data() || {};
        if (fresh.referred_by) {
            throw new https_1.HttpsError('already-exists', 'User has already been referred by another acolyte.');
        }
        // Update current user's referred_by pointer
        batch.update(currentUserRef, {
            referred_by: referrerUid
        });
        // Credit each ancestor tier with canon points
        ancestorChain.forEach((ancestor) => {
            const ancestorRef = db.collection('users').doc(ancestor.uid);
            const updates = {
                referral_points: admin.firestore.FieldValue.increment(ancestor.points)
            };
            // Tier 1 (direct referrer): +10 points and increment referral_count
            // Tier 2: +5 points only
            // Tier 3: +3 points only
            // Tier 4: +2 points only
            if (ancestor.tier === 1) {
                updates.referral_count = admin.firestore.FieldValue.increment(1);
            }
            batch.update(ancestorRef, updates);
        });
    });
    return {
        success: true,
        referrerAlias: referrerData.alias || 'Anonymous'
    };
});
/**
 * @@docblock
 * claimBounty — Firestore trigger on `users/{uid}` onUpdate
 * Purpose: Automatically rewards the recruit and their referrer with 1,000 coins each
 * when the recruit's balance crosses the 5,000 threshold for the first time.
 * Context: Runs server-side only in response to a user's balance increase.
 */
exports.claimBounty = (0, firestore_1.onDocumentUpdated)('users/{uid}', async (event) => {
    const change = event.data;
    if (!change) {
        logger.warn(`Document update triggered without data for user: ${event.params.uid}`);
        return;
    }
    const beforeData = change.before.data();
    const afterData = change.after.data();
    // Defensive check to ensure data exists
    if (!beforeData || !afterData) {
        logger.warn(`Document update triggered without data for user: ${event.params.uid}`);
        return;
    }
    // 1. Guard check: If bounty is already claimed, exit immediately to prevent double payouts
    if (afterData.bounty_claimed === true) {
        logger.info(`Bounty already claimed for user: ${event.params.uid}`);
        return;
    }
    const beforeBalance = beforeData.wallet_balance || 0;
    const afterBalance = afterData.wallet_balance || 0;
    // 2. Threshold check: We only proceed if they are crossing the 5000 coin threshold for the first time
    if (beforeBalance >= 5000 || afterBalance < 5000) {
        return;
    }
    // 3. Orphancy check: If referred_by is absent or empty, exit immediately
    const referrerUid = afterData.referred_by;
    if (!referrerUid || typeof referrerUid !== 'string' || referrerUid.trim() === '') {
        logger.info(`User ${event.params.uid} crossed threshold but has no valid referrer. Exiting.`);
        return;
    }
    const recruitUid = event.params.uid;
    const db = admin.firestore();
    logger.info(`Executing referral bounty payout. Recruit: ${recruitUid}, Referrer: ${referrerUid}`);
    try {
        // 4. Transaction: re-read bounty_claimed so overlapping trigger runs can't pay twice
        const recruitRef = db.collection('users').doc(recruitUid);
        const referrerRef = db.collection('users').doc(referrerUid);
        await db.runTransaction(async (batch) => {
            const freshRecruit = (await batch.get(recruitRef)).data() || {};
            if (freshRecruit.bounty_claimed === true)
                return;
            // A. Reward recruit and flag bounty_claimed: true
            batch.update(recruitRef, {
                wallet_balance: admin.firestore.FieldValue.increment(1000),
                bounty_claimed: true
            });
            // B. Reward referrer
            batch.update(referrerRef, {
                wallet_balance: admin.firestore.FieldValue.increment(1000)
            });
            // C. Write systemic ledger card to recruit's transactions subcollection
            const recruitTxRef = recruitRef.collection('transactions').doc();
            batch.set(recruitTxRef, {
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                type: 'SYSTEM',
                delta: 1000,
                ledger_impact: 'WALLET',
                message: 'BOUNTY ACTIVATED: REFERRAL THRESHOLD REACHED',
                settled: true
            });
            // D. Write systemic ledger card to referrer's transactions subcollection
            const referrerTxRef = referrerRef.collection('transactions').doc();
            batch.set(referrerTxRef, {
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                type: 'SYSTEM',
                delta: 1000,
                ledger_impact: 'WALLET',
                message: 'BOUNTY ACTIVATED: REFERRAL THRESHOLD REACHED',
                settled: true
            });
        });
        logger.info(`Referral bounty batch successfully committed for recruit ${recruitUid} and referrer ${referrerUid}`);
    }
    catch (error) {
        logger.error(`Error processing atomic referral bounty batch:`, error);
        throw error;
    }
    return;
});
//# sourceMappingURL=referral.js.map