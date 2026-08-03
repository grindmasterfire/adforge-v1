"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bestowRank = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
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
exports.bestowRank = functions.https.onCall(async (data, context) => {
    // 1. Authenticate caller strictly
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = context.auth.uid;
    const { crewId, targetUid, newRole } = data;
    if (!crewId || !targetUid || !newRole) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters [crewId, targetUid, newRole].');
    }
    const db = admin.firestore();
    // 2. Classify role type - Commissioned roles are Mod, Admin, Founder
    const commissionedRoles = ['Mod', 'Admin', 'Founder']; // Canon (Bug #50 Correction): Purged 'King' since it is a dead role and does not exist in real Firestore user documents.
    const isCommissionedTarget = commissionedRoles.includes(newRole);
    // 3. Verify the crew document exists
    const crewRef = db.collection('crews').doc(crewId);
    const crewSnap = await crewRef.get();
    if (!crewSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'The specified crew does not exist.');
    }
    // 4. Read caller's document and confirm they belong to the crew and have sufficient authority (weight >= 80)
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    if (callerData.crew_id !== crewId) {
        throw new functions.https.HttpsError('permission-denied', 'Caller does not belong to the target crew.');
    }
    const RANK_WEIGHTS = {
        'Founder': 100, 'King': 100, 'Sergeant': 90, 'Admin': 80, 'Mod': 70, 'Knight': 60, 'Bannerman': 50, 'Acolyte': 10
    };
    const callerRole = callerData.role || 'Acolyte';
    const callerWeight = RANK_WEIGHTS[callerRole] || 10;
    if (callerWeight < 80) {
        throw new functions.https.HttpsError('permission-denied', 'Insufficient rank weight to execute promotion.');
    }
    const isCallerArchitect = callerData.isArchitect === true;
    // Enforce Founder-only (or Architect) gate for Sergeant promotions
    if (newRole === 'Sergeant' && !isCallerArchitect && callerRole !== 'Founder') {
        throw new functions.https.HttpsError('permission-denied', 'Only Founders or Architects can bestow the Sergeant rank.');
    }
    // 5. Read target user details to trace previous commissioned status for counter maintenance
    const targetRef = db.collection('users').doc(targetUid);
    const targetSnap = await targetRef.get();
    if (!targetSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Target user document does not exist.');
    }
    const targetData = targetSnap.data() || {};
    if (targetData.crew_id !== crewId) {
        throw new functions.https.HttpsError('permission-denied', 'Target user does not belong to the target crew.');
    }
    const previousRole = targetData.role || 'Acolyte';
    const wasCommissionedTarget = commissionedRoles.includes(previousRole);
    const batch = db.batch();
    // 6. Enforce Quota at Crew Tier for Commissioned Roles
    if (isCommissionedTarget) {
        // Fetch all users currently possessing a commissioned role in this crew
        const usersQuery = await db.collection('users')
            .where('crew_id', '==', crewId)
            .where('role', 'in', commissionedRoles)
            .get();
        let commissionedCount = usersQuery.size;
        // Adjust count dynamically if the target is transitioning into the commissioned tier
        if (!wasCommissionedTarget) {
            commissionedCount += 1;
        }
        // Canon (Bug #52): Universal Commissioned Ratio is
        // floor(member_count * 0.4) — not a power law.
        // member_count is the live headcount of users in this crew.
        const membersSnap = await db.collection('users')
            .where('crew_id', '==', crewId)
            .get();
        const memberCount = membersSnap.size;
        const modminLimit = Math.floor(memberCount * 0.4);
        if (commissionedCount > modminLimit) {
            throw new functions.https.HttpsError('resource-exhausted', `QUOTA_REACHED — Commissioned ratio at capacity. Current: ${commissionedCount}/${modminLimit} (floor(${memberCount} * 0.4))`);
        }
        // Maintain modmin_count counter atomically on crew doc
        if (!wasCommissionedTarget) {
            batch.update(crewRef, { modmin_count: admin.firestore.FieldValue.increment(1) });
        }
    }
    else {
        // Target is being set to a non-commissioned role; decrement the counter if they were previously commissioned
        if (wasCommissionedTarget) {
            batch.update(crewRef, { modmin_count: admin.firestore.FieldValue.increment(-1) });
        }
    }
    // 7. Write clean atomic updates for the target user state
    batch.update(targetRef, {
        role: newRole,
        isBannerman: newRole === 'Bannerman'
    });
    await batch.commit();
    return { success: true };
});
//# sourceMappingURL=social.js.map