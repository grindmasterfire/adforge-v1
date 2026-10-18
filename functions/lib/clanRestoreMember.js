"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanRestoreMember = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const clanAuthority_1 = require("./clanAuthority");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * clanRestoreMember — Resurrection Power (Charter Panel 2/9)
 * A Sergeant (or King) restores a member an officer booted, as a check on
 * bad-faith leadership. Only works while the member's crew is still docked.
 * Params: { clanId, targetUid }
 */
exports.clanRestoreMember = (0, https_1.onCall)(async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    const clanId = String(request.data?.clanId || '');
    const targetUid = String(request.data?.targetUid || '');
    if (!clanId || !targetUid)
        throw new https_1.HttpsError('invalid-argument', 'clanId and targetUid are required.');
    const db = admin.firestore();
    const uid = request.auth.uid;
    return db.runTransaction(async (tx) => {
        const caller = (await tx.get(db.collection('users').doc(uid))).data();
        if (!caller || caller.clan_id !== clanId)
            throw new https_1.HttpsError('permission-denied', 'You are not in this clan.');
        const callerCrew = caller.crew_id ? (await tx.get(db.collection('crews').doc(caller.crew_id))).data() : undefined;
        const rank = (0, clanAuthority_1.clanSeat)(caller, callerCrew, clanId, uid).rank;
        if (rank !== 'Sergeant' && rank !== 'King')
            throw new https_1.HttpsError('permission-denied', 'Only Sergeants and Kings hold Resurrection Power.');
        const bootRef = db.collection('clans').doc(clanId).collection('boots').doc(targetUid);
        const targetRef = db.collection('users').doc(targetUid);
        const [boot, target] = await Promise.all([tx.get(bootRef), tx.get(targetRef)]);
        const t = target.data();
        if (!boot.exists || !t)
            throw new https_1.HttpsError('not-found', 'No boot on record for this member.');
        const targetCrew = t.crew_id ? (await tx.get(db.collection('crews').doc(t.crew_id))).data() : undefined;
        if (!targetCrew || targetCrew.clan_id !== clanId)
            throw new https_1.HttpsError('failed-precondition', 'Their crew is no longer docked in this clan.');
        tx.update(targetRef, { clan_id: clanId });
        tx.delete(bootRef);
        return { success: true };
    });
});
//# sourceMappingURL=clanRestoreMember.js.map