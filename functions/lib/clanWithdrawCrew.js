"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanWithdrawCrew = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const clanKing_1 = require("./clanKing");
const clanSever_1 = require("./clanSever");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * clanWithdrawCrew — HTTPS Callable
 * Charter (Unilateral Withdrawal): a crew King may take their crew out of the
 * clan at any time, no vote. If that drops a clan that had reached 4 crews
 * below the floor, the 168-hour INTEGRITY_WARNING clock starts. The deed
 * holder must hand the deed to another King first (unless theirs is the last
 * crew, which ends the clan). Members' tickets are untouched.
 * Params: { clanId: string }
 */
exports.clanWithdrawCrew = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const clanId = String(request.data?.clanId || '');
    if (!clanId) {
        throw new https_1.HttpsError('invalid-argument', 'clanId is required.');
    }
    const db = admin.firestore();
    const uid = request.auth.uid;
    const clanRef = db.collection('clans').doc(clanId);
    const remaining = await db.runTransaction(async (tx) => {
        const { user, crewRef } = await (0, clanKing_1.loadKing)(tx, db, uid, clanId);
        const clan = (await tx.get(clanRef)).data();
        if (!clan || clan.status !== 'ACTIVE') {
            throw new https_1.HttpsError('failed-precondition', 'This clan is not active.');
        }
        const docked = await tx.get(db.collection('crews').where('clan_id', '==', clanId));
        const left = docked.size - 1;
        if (clan.founder_uid === uid && left > 0) {
            throw new https_1.HttpsError('failed-precondition', 'Transfer the Alliance Deed to another King before leaving.');
        }
        const members = await tx.get(db.collection('users').where('crew_id', '==', user.crew_id));
        members.docs.forEach(m => tx.update(m.ref, { clan_id: null, clan_role: null }));
        tx.update(crewRef, { clan_id: null });
        const votes = { ...(clan.dissolution_votes || {}) };
        delete votes[uid];
        tx.update(clanRef, {
            member_crews: firestore_1.FieldValue.arrayRemove(user.crew_id),
            activeCrews: left,
            dissolution_votes: votes,
            // Start the one-week clock only on a drop below the floor of a clan that had reached it
            ...(clan.reached_quorum && left < clanSever_1.CLAN_QUORUM && !clan.integrity_warning_at
                ? { integrity_warning_at: Date.now() } : {})
        });
        return left;
    });
    if (remaining === 0)
        await (0, clanSever_1.severClan)(db, clanId, 'DISSOLVED');
    return { success: true, remainingCrews: remaining };
});
//# sourceMappingURL=clanWithdrawCrew.js.map