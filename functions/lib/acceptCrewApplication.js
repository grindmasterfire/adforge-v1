"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptCrewApplication = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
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
    // 3. Verify the crew document exists
    const crewRef = db.collection('crews').doc(crewId);
    const crewSnap = await crewRef.get();
    if (!crewSnap.exists) {
        throw new https_1.HttpsError('not-found', 'The specified crew does not exist.');
    }
    // 4. Read the application doc — auto-ID, not applicant uid. The applicant's uid lives
    // inside the document data (written by applyToCrewAction).
    const applicationRef = crewRef.collection('applications').doc(applicationId);
    const applicationSnap = await applicationRef.get();
    if (!applicationSnap.exists) {
        throw new https_1.HttpsError('not-found', 'The specified application does not exist.');
    }
    const applicationData = applicationSnap.data() || {};
    const applicantUid = applicationData.uid;
    if (!applicantUid) {
        throw new https_1.HttpsError('failed-precondition', 'Application document is missing a uid field.');
    }
    // Power comes from the applicant's server-owned profile, never the application
    // form (applicant-written — trusting it let anyone inflate crew total_power).
    const applicantRef = db.collection('users').doc(applicantUid);
    const applicantSnap = await applicantRef.get();
    if (!applicantSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Applicant profile not found.');
    }
    const applicant = applicantSnap.data() || {};
    if (applicant.crew_id) {
        throw new https_1.HttpsError('failed-precondition', 'Applicant is already in a crew.');
    }
    const applicantPower = Math.max(0, Math.floor(applicant.power || 0));
    // 5. Atomic batch: induct the applicant, remove the application, update crew totals
    const batch = db.batch();
    batch.update(applicantRef, {
        crew_id: crewId,
        role: 'Acolyte',
        clan_id: crewSnap.data()?.clan_id || null // new member inherits the crew's clan
    });
    batch.delete(applicationRef);
    batch.update(crewRef, {
        members_count: admin.firestore.FieldValue.increment(1),
        total_power: admin.firestore.FieldValue.increment(applicantPower),
        power_log: admin.firestore.FieldValue.arrayUnion({ power: applicantPower, ts: Date.now() })
    });
    await batch.commit();
    return { success: true };
});
//# sourceMappingURL=acceptCrewApplication.js.map