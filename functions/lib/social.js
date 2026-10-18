"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bestowRank = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * @@docblock
 * Purpose: Server-side enforcement gate for commissioned-rank promotion at crew tier.
 * Params:
 *   - crewId (string): The ID of the crew where promotion is occurring
 *   - targetUid (string): The UID of the user whose rank is changing
 *   - newRole (string): The target rank being bestowed
 * Context: Called from the client. Verified caller has Admin/Founder privileges. Enforces 40% cap on commissioned member roles.
 * Canon Reference: Bug #50 — Universal Commissioned Ratio
 */
exports.bestowRank = (0, https_1.onCall)(async (request) => {
    // 1. Authenticate caller strictly
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = request.auth.uid;
    const { crewId, targetUid, newRole } = request.data || {};
    if (!crewId || !targetUid || !newRole) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required parameters [crewId, targetUid, newRole].');
    }
    const db = admin.firestore();
    const RANK_WEIGHTS = {
        'Founder': 100, 'Sergeant': 90, 'Admin': 80, 'Mod': 70, 'Acolyte': 10
    };
    // Bestowable crew ranks only. Founder moves by deed transfer; Knight and
    // Bannerman are earned nightly by stake (vanguard.ts), never handed out.
    const BESTOWABLE = ['Sergeant', 'Admin', 'Mod', 'Acolyte'];
    if (typeof newRole !== 'string' || !BESTOWABLE.includes(newRole)) {
        throw new https_1.HttpsError('invalid-argument', 'That rank cannot be bestowed.');
    }
    if (callerUid === targetUid) {
        throw new https_1.HttpsError('invalid-argument', 'Cannot change your own rank.');
    }
    const commissionedRoles = ['Mod', 'Admin', 'Founder'];
    const crewRef = db.collection('crews').doc(crewId);
    const callerRef = db.collection('users').doc(callerUid);
    const targetRef = db.collection('users').doc(targetUid);
    // One transaction: the 40% count and the write can't race another promotion
    await db.runTransaction(async (tx) => {
        const [crewSnap, callerSnap, targetSnap] = await Promise.all([tx.get(crewRef), tx.get(callerRef), tx.get(targetRef)]);
        if (!crewSnap.exists)
            throw new https_1.HttpsError('not-found', 'The specified crew does not exist.');
        const caller = callerSnap.data() || {};
        const target = targetSnap.data() || {};
        if (caller.crew_id !== crewId || target.crew_id !== crewId) {
            throw new https_1.HttpsError('permission-denied', 'Both members must belong to this crew.');
        }
        const callerRole = caller.role || 'Acolyte';
        const callerWeight = RANK_WEIGHTS[callerRole] || 10;
        const targetWeight = RANK_WEIGHTS[target.role || 'Acolyte'] || 10;
        if (callerWeight < 80)
            throw new https_1.HttpsError('permission-denied', 'Insufficient rank weight to execute promotion.');
        if (newRole === 'Sergeant' && callerRole !== 'Founder') {
            throw new https_1.HttpsError('permission-denied', 'Only Founders can bestow the Sergeant rank.');
        }
        // Only ranks strictly below your own, and only on members below you —
        // an Admin can't mint Admins or demote a peer, the Founder, or a Sergeant
        if ((RANK_WEIGHTS[newRole] || 10) >= callerWeight || targetWeight >= callerWeight) {
            throw new https_1.HttpsError('permission-denied', 'You can only bestow ranks below your own, on members below you.');
        }
        const wasCommissioned = commissionedRoles.includes(target.role || 'Acolyte');
        const isCommissioned = commissionedRoles.includes(newRole);
        if (isCommissioned && !wasCommissioned) {
            // Canon (Bug #50/#52): commissioned seats (Mod/Admin/Founder) ≤ floor(members × 0.4)
            const members = await tx.get(db.collection('users').where('crew_id', '==', crewId));
            const commissioned = members.docs.filter(d => commissionedRoles.includes(d.data().role)).length + 1;
            const limit = Math.floor(members.size * 0.4);
            if (commissioned > limit) {
                throw new https_1.HttpsError('resource-exhausted', `QUOTA_REACHED — Commissioned ratio at capacity. Current: ${commissioned}/${limit} (floor(${members.size} * 0.4))`);
            }
            tx.update(crewRef, { modmin_count: firestore_1.FieldValue.increment(1) });
        }
        else if (!isCommissioned && wasCommissioned) {
            tx.update(crewRef, { modmin_count: firestore_1.FieldValue.increment(-1) });
        }
        // Rank only: Vanguard flags (isKnight/isBannerman) are the census's, not ours
        tx.update(targetRef, { role: newRole });
    });
    return { success: true };
});
//# sourceMappingURL=social.js.map