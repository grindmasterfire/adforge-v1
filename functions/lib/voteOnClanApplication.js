"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.voteOnClanApplication = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const clanSever_1 = require("./clanSever");
// Canon: 9 crews x 50 members = the 450-member clan ceiling
const CLAN_CREW_CAPACITY = 9;
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * voteOnClanApplication — HTTPS Callable Function
 * Purpose: Founders of the clan's member crews vote on a crew's application.
 * Majority of active member crews accepts; half or more against declines.
 * On accept, the crew and all its members are linked to the clan.
 * Params: { clanId: string, applicationId: string, vote: boolean }
 */
exports.voteOnClanApplication = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const clanId = String(request.data?.clanId || '');
    const applicationId = String(request.data?.applicationId || '');
    const vote = request.data?.vote === true;
    if (!clanId || !applicationId) {
        throw new https_1.HttpsError('invalid-argument', 'clanId and applicationId are required.');
    }
    const db = admin.firestore();
    const uid = request.auth.uid;
    const clanRef = db.collection('clans').doc(clanId);
    const appRef = clanRef.collection('applications').doc(applicationId);
    return db.runTransaction(async (tx) => {
        const voter = (await tx.get(db.collection('users').doc(uid))).data();
        if (!voter || voter.role !== 'Founder' || voter.clan_id !== clanId || !voter.crew_id) {
            throw new https_1.HttpsError('permission-denied', 'Only Founders of member crews may vote.');
        }
        const voterCrew = (await tx.get(db.collection('crews').doc(voter.crew_id))).data();
        if (!voterCrew || voterCrew.founder_id !== uid || voterCrew.clan_id !== clanId) {
            throw new https_1.HttpsError('permission-denied', 'Only Founders of member crews may vote.');
        }
        const app = (await tx.get(appRef)).data();
        if (!app || app.status !== 'PENDING') {
            throw new https_1.HttpsError('failed-precondition', 'Application is not pending.');
        }
        const voterUids = app.voter_uids || [];
        if (voterUids.includes(uid)) {
            throw new https_1.HttpsError('already-exists', 'ALREADY_VOTED');
        }
        const activeCrews = await tx.get(db.collection('crews')
            .where('clan_id', '==', clanId).where('status', '==', 'ACTIVE'));
        const totalCrews = activeCrews.size || 1;
        const votesFor = (app.votes_for || 0) + (vote ? 1 : 0);
        const votesAgainst = (app.votes_against || 0) + (vote ? 0 : 1);
        const status = votesFor > totalCrews / 2 ? 'ACCEPTED'
            : votesAgainst >= totalCrews / 2 ? 'DECLINED' : 'PENDING';
        let newMembers = null;
        if (status === 'ACCEPTED') {
            const applyingCrew = (await tx.get(db.collection('crews').doc(app.crew_id))).data();
            if (!applyingCrew || applyingCrew.clan_id) {
                throw new https_1.HttpsError('failed-precondition', 'The applying crew is no longer available.');
            }
            // Canon: 9 crews × 50 members = the 450-member federation ceiling
            if (activeCrews.size >= CLAN_CREW_CAPACITY) {
                throw new https_1.HttpsError('resource-exhausted', `Clan is full (${CLAN_CREW_CAPACITY} crews).`);
            }
            newMembers = await tx.get(db.collection('users').where('crew_id', '==', app.crew_id));
        }
        tx.update(appRef, { voter_uids: [...voterUids, uid], votes_for: votesFor, votes_against: votesAgainst, status });
        if (newMembers) {
            const docked = activeCrews.size + 1;
            tx.update(clanRef, {
                member_crews: admin.firestore.FieldValue.arrayUnion(app.crew_id),
                activeCrews: docked,
                // Charter: reaching 4 crews arms the integrity floor; a 4th dock clears a running warning
                ...(docked >= clanSever_1.CLAN_QUORUM ? { reached_quorum: true, integrity_warning_at: null } : {})
            });
            tx.update(db.collection('crews').doc(app.crew_id), { clan_id: clanId });
            newMembers.docs.forEach(m => tx.update(m.ref, { clan_id: clanId }));
        }
        return { status };
    });
});
//# sourceMappingURL=voteOnClanApplication.js.map