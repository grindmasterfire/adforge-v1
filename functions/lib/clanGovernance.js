"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanMuteMember = exports.clanBootMember = exports.clanBestowRank = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const RANK_WEIGHTS = {
    Founder: 100,
    Sergeant: 90,
    Admin: 80,
    Mod: 70,
    Knight: 60,
    Bannerman: 50,
    Acolyte: 10,
};
// Shared security helper for clan governance operations
async function verifyClanAuthority(context, clanId, targetUid) {
    // Auth check: throw unauthenticated if no context.auth
    if (!context || !context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = context.auth.uid;
    const db = admin.firestore();
    // Read caller's users/{callerUid} doc — throw not-found if missing
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    // Verify caller.clan_id exists — throw failed-precondition if null
    if (!callerData.clan_id) {
        throw new functions.https.HttpsError('failed-precondition', 'Caller does not belong to any clan.');
    }
    // Cross-check caller's clan_id matches clanId parameter
    if (callerData.clan_id !== clanId) {
        throw new functions.https.HttpsError('permission-denied', 'Caller does not belong to the target clan.');
    }
    // Read target's users/{targetUid} doc — throw not-found if missing
    const targetRef = db.collection('users').doc(targetUid);
    const targetSnap = await targetRef.get();
    if (!targetSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Target user document does not exist.');
    }
    const targetData = targetSnap.data() || {};
    // Verify target.clan_id === caller.clan_id — throw permission-denied if mismatch
    if (targetData.clan_id !== callerData.clan_id) {
        throw new functions.https.HttpsError('permission-denied', 'Target user does not belong to caller clan.');
    }
    const callerRole = callerData.role || callerData.clan_role || 'Acolyte';
    const callerWeight = RANK_WEIGHTS[callerRole] || 10;
    const isArchitect = callerData.isArchitect === true;
    return { db, callerUid, callerData, targetRef, targetData, callerWeight, isArchitect };
}
// Clan rank bestow — caller+target clan_id verified server-side before any write
exports.clanBestowRank = functions.https.onCall(async (data, context) => {
    const { clanId, targetUid, newRole } = data || {};
    if (!clanId || !targetUid || !newRole) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters [clanId, targetUid, newRole].');
    }
    const { db, targetRef, targetData, callerWeight, isArchitect } = await verifyClanAuthority(context, clanId, targetUid);
    // Verify callerWeight >= 70 (Mod or above) — throw permission-denied if not
    if (callerWeight < 70 && !isArchitect) {
        throw new functions.https.HttpsError('permission-denied', 'Insufficient rank weight to bestow rank.');
    }
    // Verify target is NOT the clan Founder (role === 'Founder') — cannot bestow on Founder
    const targetRole = targetData.role || targetData.clan_role;
    if (targetRole === 'Founder') {
        throw new functions.https.HttpsError('permission-denied', 'Cannot alter the rank of the clan Founder.');
    }
    const batch = db.batch();
    batch.update(targetRef, { clan_role: newRole });
    await batch.commit();
    return { success: true };
});
// Clan boot — severs target clan membership atomically, decrements clan member count
exports.clanBootMember = functions.https.onCall(async (data, context) => {
    const { clanId, targetUid } = data || {};
    if (!clanId || !targetUid) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters [clanId, targetUid].');
    }
    const { db, callerData, targetRef, targetData, callerWeight, isArchitect } = await verifyClanAuthority(context, clanId, targetUid);
    // Verify callerWeight >= 70 — throw permission-denied if not
    if (callerWeight < 70 && !isArchitect) {
        throw new functions.https.HttpsError('permission-denied', 'Insufficient rank weight to boot member.');
    }
    // Verify target role !== 'Founder' — cannot boot Founder
    const targetRole = targetData.role || targetData.clan_role;
    if (targetRole === 'Founder') {
        throw new functions.https.HttpsError('permission-denied', 'Cannot boot the clan Founder.');
    }
    const clanRef = db.collection('clans').doc(callerData.clan_id);
    const batch = db.batch();
    batch.update(targetRef, { clan_id: null, clan_role: null });
    batch.update(clanRef, { members_count: admin.firestore.FieldValue.increment(-1) });
    await batch.commit();
    return { success: true };
});
// Clan enclave mute — 30-minute server-enforced silence, clan membership verified before write
exports.clanMuteMember = functions.https.onCall(async (data, context) => {
    const { clanId, targetUid } = data || {};
    if (!clanId || !targetUid) {
        throw new functions.https.HttpsError('invalid-argument', 'Missing required parameters [clanId, targetUid].');
    }
    const { db, targetRef, callerWeight, isArchitect } = await verifyClanAuthority(context, clanId, targetUid);
    // Verify callerWeight >= 70 — throw permission-denied if not
    if (callerWeight < 70 && !isArchitect) {
        throw new functions.https.HttpsError('permission-denied', 'Insufficient rank weight to mute member.');
    }
    const batch = db.batch();
    batch.update(targetRef, { clan_mute_expiry: Date.now() + 1800000 }); // 30 minutes
    await batch.commit();
    return { success: true };
});
//# sourceMappingURL=clanGovernance.js.map