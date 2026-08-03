"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanInitiateDissolution = exports.clanExecuteSeal = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// Alliance seal ratification — Founder-only, verifies PENDING status before sealing
exports.clanExecuteSeal = functions.https.onCall(async (data, context) => {
    if (!context || !context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { clanId } = data || {};
    if (!clanId) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required parameter [clanId].');
    }
    const callerUid = context.auth.uid;
    const db = admin.firestore();
    // Read caller's users/{callerUid} doc
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    // Verify caller.clan_id === clanId — throw permission-denied if not
    if (callerData.clan_id !== clanId) {
        throw new functions.https.HttpsError('permission-denied', 'Caller does not belong to the target clan.');
    }
    // Verify caller role === 'Founder' or isArchitect — throw permission-denied if not (LEADER-only action)
    const callerRole = callerData.role || callerData.clan_role;
    const isArchitect = callerData.isArchitect === true;
    if (callerRole !== 'Founder' && !isArchitect) {
        throw new functions.https.HttpsError('permission-denied', 'Only the Founder or Architect can seal the alliance.');
    }
    // Read clans/{clanId} doc — throw not-found if missing
    const clanRef = db.collection('clans').doc(clanId);
    const clanSnap = await clanRef.get();
    if (!clanSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Target clan document does not exist.');
    }
    const clanData = clanSnap.data() || {};
    // Verify clan.alliance_status === 'PENDING' — throw failed-precondition if not
    if (clanData.alliance_status !== 'PENDING') {
        throw new functions.https.HttpsError('failed-precondition', 'Clan alliance status is not PENDING.');
    }
    const batch = db.batch();
    batch.update(clanRef, { alliance_status: 'SEALED', sealed_at: Date.now() });
    await batch.commit();
    return { success: true };
});
// Clan dissolution — Founder-only irreversible action, sets DISSOLVING status for downstream cleanup
exports.clanInitiateDissolution = functions.https.onCall(async (data, context) => {
    if (!context || !context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { clanId } = data || {};
    if (!clanId) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required parameter [clanId].');
    }
    const callerUid = context.auth.uid;
    const db = admin.firestore();
    // Read caller's users/{callerUid} doc
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    // Verify caller.clan_id === clanId — throw permission-denied if not
    if (callerData.clan_id !== clanId) {
        throw new functions.https.HttpsError('permission-denied', 'Caller does not belong to the target clan.');
    }
    // Verify caller role === 'Founder' or isArchitect — throw permission-denied if not (LEADER-only action)
    const callerRole = callerData.role || callerData.clan_role;
    const isArchitect = callerData.isArchitect === true;
    if (callerRole !== 'Founder' && !isArchitect) {
        throw new functions.https.HttpsError('permission-denied', 'Only the Founder or Architect can initiate clan dissolution.');
    }
    // Read clans/{clanId} doc — throw not-found if missing
    const clanRef = db.collection('clans').doc(clanId);
    const clanSnap = await clanRef.get();
    if (!clanSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Target clan document does not exist.');
    }
    const batch = db.batch();
    batch.update(clanRef, { status: 'DISSOLVING', dissolution_initiated_at: Date.now() });
    await batch.commit();
    return { success: true };
});
//# sourceMappingURL=clanAlliance.js.map