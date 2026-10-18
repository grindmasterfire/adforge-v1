"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyToClan = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * applyToClan — HTTPS Callable Function
 * Purpose: A crew Founder applies for their crew to join a clan. Crew identity
 * and name come from the server, not the client. Vote tallies start at zero
 * and can only change through voteOnClanApplication.
 * Params: { clanId: string, statement: string }
 */
exports.applyToClan = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const clanId = String(request.data?.clanId || '');
    const statement = String(request.data?.statement || '').trim().slice(0, 2000);
    if (!clanId) {
        throw new https_1.HttpsError('invalid-argument', 'clanId is required.');
    }
    const db = admin.firestore();
    const uid = request.auth.uid;
    const user = (await db.collection('users').doc(uid).get()).data();
    if (!user || user.role !== 'Founder' || !user.crew_id) {
        throw new https_1.HttpsError('permission-denied', 'Only a crew Founder can apply to a clan.');
    }
    const crew = (await db.collection('crews').doc(user.crew_id).get()).data();
    if (!crew || crew.founder_id !== uid) {
        throw new https_1.HttpsError('permission-denied', 'You must hold your crew\'s deed.');
    }
    if (crew.clan_id) {
        throw new https_1.HttpsError('failed-precondition', 'Your crew is already in a clan.');
    }
    const clanRef = db.collection('clans').doc(clanId);
    if (!(await clanRef.get()).exists) {
        throw new https_1.HttpsError('not-found', 'Clan not found.');
    }
    // One open application per crew per clan
    const open = await clanRef.collection('applications')
        .where('crew_id', '==', user.crew_id).where('status', '==', 'PENDING').limit(1).get();
    if (!open.empty) {
        throw new https_1.HttpsError('already-exists', 'Your crew already has a pending application.');
    }
    await clanRef.collection('applications').add({
        crew_id: user.crew_id,
        crew_name: crew.name || 'Unknown Crew',
        applying_founder_uid: uid,
        clan_id: clanId,
        statement,
        timestamp: Date.now(),
        status: 'PENDING',
        votes_for: 0,
        votes_against: 0,
        voter_uids: []
    });
    return { success: true };
});
//# sourceMappingURL=applyToClan.js.map