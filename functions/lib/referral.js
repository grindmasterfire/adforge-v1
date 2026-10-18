"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerReferral = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const REFERRAL_CLAIM_WINDOW_MS = 24 * 60 * 60 * 1000;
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
    // A referral is claimed at signup (identitySlice registers the landing code
    // right after the profile is created). An established account can't attach
    // itself to a referrer later to hand out network points on demand.
    const createdMs = currentUserData.created_at?.toMillis ? currentUserData.created_at.toMillis() : 0;
    if (!createdMs || Date.now() - createdMs > REFERRAL_CLAIM_WINDOW_MS) {
        throw new https_1.HttpsError('failed-precondition', 'Referral codes can only be entered when the account is created.');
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
                referral_points: firestore_1.FieldValue.increment(ancestor.points)
            };
            // Tier 1 (direct referrer): +10 points and increment referral_count
            // Tier 2: +5 points only
            // Tier 3: +3 points only
            // Tier 4: +2 points only
            if (ancestor.tier === 1) {
                updates.referral_count = firestore_1.FieldValue.increment(1);
            }
            else {
                // Deep-tier headcount, kept server-side (the client can only query 10 branches at a time)
                updates[`network_t${ancestor.tier}_count`] = firestore_1.FieldValue.increment(1);
            }
            batch.update(ancestorRef, updates);
        });
    });
    return {
        success: true,
        referrerAlias: referrerData.alias || 'Anonymous'
    };
});
//# sourceMappingURL=referral.js.map