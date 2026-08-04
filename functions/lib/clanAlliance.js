"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanInitiateDissolution = exports.clanExecuteSeal = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// Alliance seal ratification — Founder-only, verifies PENDING status before sealing
exports.clanExecuteSeal = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { clanId } = request.data || {};
    if (!clanId) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required parameter [clanId].');
    }
    const callerUid = request.auth.uid;
    const db = admin.firestore();
    // Read caller's users/{callerUid} doc
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    // Verify caller.clan_id === clanId — throw permission-denied if not
    if (callerData.clan_id !== clanId) {
        throw new https_1.HttpsError('permission-denied', 'Caller does not belong to the target clan.');
    }
    // Verify caller role === 'Founder' or isArchitect — throw permission-denied if not (LEADER-only action)
    const callerRole = callerData.role || callerData.clan_role;
    const isArchitect = callerData.isArchitect === true;
    if (callerRole !== 'Founder' && !isArchitect) {
        throw new https_1.HttpsError('permission-denied', 'Only the Founder or Architect can seal the alliance.');
    }
    // Read clans/{clanId} doc — throw not-found if missing
    const clanRef = db.collection('clans').doc(clanId);
    const clanSnap = await clanRef.get();
    if (!clanSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Target clan document does not exist.');
    }
    const clanData = clanSnap.data() || {};
    // Verify clan.alliance_status === 'PENDING' — throw failed-precondition if not
    if (clanData.alliance_status !== 'PENDING') {
        throw new https_1.HttpsError('failed-precondition', 'Clan alliance status is not PENDING.');
    }
    const batch = db.batch();
    batch.update(clanRef, { alliance_status: 'SEALED', sealed_at: Date.now() });
    await batch.commit();
    return { success: true };
});
// Clan dissolution — Founder-only irreversible action. Severs every member's
// clan attachment, deletes all clan subcollections, and archives the clan
// doc as DISSOLVED. clan_raffles/clan_raffle_history are deliberately left
// untouched — in-flight drums ride out to their scheduled closeRaffle draw.
exports.clanInitiateDissolution = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const { clanId } = request.data || {};
    if (!clanId) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required parameter [clanId].');
    }
    const callerUid = request.auth.uid;
    const db = admin.firestore();
    // Read caller's users/{callerUid} doc
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    // Verify caller.clan_id === clanId — throw permission-denied if not
    if (callerData.clan_id !== clanId) {
        throw new https_1.HttpsError('permission-denied', 'Caller does not belong to the target clan.');
    }
    // Verify caller role === 'Founder' or isArchitect — throw permission-denied if not (LEADER-only action)
    const callerRole = callerData.role || callerData.clan_role;
    const isArchitect = callerData.isArchitect === true;
    if (callerRole !== 'Founder' && !isArchitect) {
        throw new https_1.HttpsError('permission-denied', 'Only the Founder or Architect can initiate clan dissolution.');
    }
    // Read clans/{clanId} doc — throw not-found if missing
    const clanRef = db.collection('clans').doc(clanId);
    const clanSnap = await clanRef.get();
    if (!clanSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Target clan document does not exist.');
    }
    // Chunked batch writer — flushes at 400 ops, matching the vanguard.ts/clanYield.ts convention
    let batch = db.batch();
    let opCount = 0;
    const commitIfFull = async () => {
        if (opCount >= 400) {
            await batch.commit();
            batch = db.batch();
            opCount = 0;
        }
    };
    // 1. Sever every member's clan attachment (mirrors clanBootMember's per-member field-clear)
    const membersSnap = await db.collection('users').where('clan_id', '==', clanId).get();
    for (const memberDoc of membersSnap.docs) {
        batch.update(memberDoc.ref, { clan_id: null, clan_role: null });
        opCount++;
        await commitIfFull();
    }
    const membersSevered = membersSnap.size;
    // 2. Delete all clan subcollection documents. clan_raffles/clan_raffle_history
    // are intentionally excluded — see function-level comment above.
    const CLAN_SUBCOLLECTIONS = ['signal', 'wall', 'enclave_messages', 'enclave_threads', 'applications'];
    for (const sub of CLAN_SUBCOLLECTIONS) {
        const subSnap = await clanRef.collection(sub).get();
        for (const subDoc of subSnap.docs) {
            batch.delete(subDoc.ref);
            opCount++;
            await commitIfFull();
        }
    }
    // Flush any remaining member/subcollection ops before the final status update
    if (opCount > 0) {
        await batch.commit();
    }
    // 3. Archive the clan document — never hard-delete, matches raffle/breadloop closing convention
    await clanRef.update({ status: 'DISSOLVED', dissolved_at: Date.now() });
    return { success: true, members_severed: membersSevered };
});
//# sourceMappingURL=clanAlliance.js.map