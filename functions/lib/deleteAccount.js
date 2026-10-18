"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAccount = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * deleteAccount — HTTPS Callable (Google Play account-deletion requirement)
 * Params: { confirm: 'DELETE' }
 * Leaves the crew (Founders must hand off the deed or dissolve first, same as
 * leaveCrew), releases the alias, deletes the profile and everything under it,
 * then the sign-in account. Deleting the profile fires retractReferralPoints
 * and mirrorPublicProfile. Kept on purpose: payout_requests already queued
 * (still owed and paid) and the payout_destinations claim (so a recreated
 * account can't reuse a payout handle to farm another referral bounty).
 */
exports.deleteAccount = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    if (request.data?.confirm !== 'DELETE') {
        throw new https_1.HttpsError('invalid-argument', 'Type DELETE to confirm.');
    }
    const uid = request.auth.uid;
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    await db.runTransaction(async (tx) => {
        const user = (await tx.get(userRef)).data();
        if (!user)
            return; // nothing left but the sign-in account
        // All reads first (Firestore transactions require reads before writes)
        const crewRef = user.crew_id ? db.collection('crews').doc(String(user.crew_id)) : null;
        const claimRef = user.alias_lower ? db.collection('aliases').doc(String(user.alias_lower)) : null;
        const crew = crewRef ? (await tx.get(crewRef)).data() : undefined;
        const claim = claimRef ? (await tx.get(claimRef)).data() : undefined;
        if (crew?.founder_id === uid && crew?.status !== 'DISSOLVED') {
            throw new https_1.HttpsError('failed-precondition', 'Transfer the crew deed or dissolve your crew before deleting your account.');
        }
        if (crewRef && crew) {
            tx.update(crewRef, {
                members_count: firestore_1.FieldValue.increment(-1),
                ...(['Mod', 'Admin'].includes(user.role) ? { modmin_count: firestore_1.FieldValue.increment(-1) } : {})
            });
        }
        if (claimRef && claim?.uid === uid)
            tx.delete(claimRef);
    });
    // Profile + subcollections (transactions, inbox, hotline, notifications, blocks, mutes)
    await db.recursiveDelete(userRef);
    await admin.auth().deleteUser(uid).catch((err) => {
        // Already gone is fine; anything else should surface
        if (err?.code !== 'auth/user-not-found')
            throw err;
    });
    return { success: true };
});
//# sourceMappingURL=deleteAccount.js.map