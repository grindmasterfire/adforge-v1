"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptCrewApplication = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
// Canon: 9 crews × 50 = the 450-member clan ceiling
const CREW_CAPACITY = 50;
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * acceptCrewApplication — HTTPS Callable Function
 * Purpose: Server-side replacement for the broken client-side acceptApplication batch
 * write in socialSlice.tsx, which tried to write crew_id/role onto the applicant's own
 * document from the accepting officer's session. role and crew_id are both locked in
 * firestore.rules' noServerOnlyUserFields() — only the Admin SDK can write them, which
 * is why this must run server-side.
 * Params:
 *   - crewId (string)
 *   - applicationId (string): the application doc's Firestore auto-ID (crews/{crewId}/
 *     applications/{applicationId}) — applications are NOT keyed by applicant uid.
 * Canon Reference: mirrors the auth/authority pattern in bestowRank (social.ts).
 */
exports.acceptCrewApplication = (0, https_1.onCall)(async (request) => {
    // 1. Authenticate caller strictly
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = request.auth.uid;
    const { crewId, applicationId } = request.data || {};
    if (!crewId || !applicationId) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required parameters [crewId, applicationId].');
    }
    const db = admin.firestore();
    // 2. Verify caller belongs to the crew and holds sufficient rank weight (Admin+, >= 80)
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    if (callerData.crew_id !== crewId) {
        throw new https_1.HttpsError('permission-denied', 'Caller does not belong to the target crew.');
    }
    const RANK_WEIGHTS = {
        'Founder': 100, 'King': 100, 'Sergeant': 90, 'Admin': 80, 'Mod': 70, 'Knight': 60, 'Bannerman': 50, 'Acolyte': 10
    };
    const callerRole = callerData.role || 'Acolyte';
    const callerWeight = RANK_WEIGHTS[callerRole] || 10;
    if (callerWeight < 80) {
        throw new https_1.HttpsError('permission-denied', 'Insufficient rank weight to accept applications.');
    }
    const crewRef = db.collection('crews').doc(crewId);
    const applicationRef = crewRef.collection('applications').doc(applicationId);
    // One transaction: two crews accepting the same applicant at once can't both
    // succeed, and the 50-seat cap can't be overshot by simultaneous accepts
    await db.runTransaction(async (tx) => {
        const [crewSnap, applicationSnap] = await Promise.all([tx.get(crewRef), tx.get(applicationRef)]);
        if (!crewSnap.exists)
            throw new https_1.HttpsError('not-found', 'The specified crew does not exist.');
        if (!applicationSnap.exists)
            throw new https_1.HttpsError('not-found', 'The specified application does not exist.');
        const crew = crewSnap.data() || {};
        if (crew.status && crew.status !== 'ACTIVE') {
            throw new https_1.HttpsError('failed-precondition', 'This crew is not accepting members.');
        }
        if ((crew.members_count || 0) >= CREW_CAPACITY) {
            throw new https_1.HttpsError('resource-exhausted', `Crew is full (${CREW_CAPACITY} members).`);
        }
        // The applicant's uid lives in the (auto-ID) application doc
        const applicantUid = applicationSnap.data()?.uid;
        if (!applicantUid)
            throw new https_1.HttpsError('failed-precondition', 'Application document is missing a uid field.');
        const applicantRef = db.collection('users').doc(applicantUid);
        const applicantSnap = await tx.get(applicantRef);
        if (!applicantSnap.exists)
            throw new https_1.HttpsError('not-found', 'Applicant profile not found.');
        if (applicantSnap.data()?.crew_id)
            throw new https_1.HttpsError('failed-precondition', 'Applicant is already in a crew.');
        if ((applicantSnap.data()?.banned_from_crews || []).includes(crewId)) {
            throw new https_1.HttpsError('permission-denied', 'This applicant was banned from your crew.');
        }
        tx.update(applicantRef, {
            crew_id: crewId,
            role: 'Acolyte',
            clan_id: crew.clan_id || null, // new member inherits the crew's clan
            isBooted: false,
            booted_from_crew: null
        });
        tx.delete(applicationRef);
        // No Power moves with the member: Crew Delta counts production banked while
        // docked (settleArrears.ts), so crew-hopping can't carry a big earner's history
        tx.update(crewRef, { members_count: firestore_1.FieldValue.increment(1) });
    });
    return { success: true };
});
//# sourceMappingURL=acceptCrewApplication.js.map