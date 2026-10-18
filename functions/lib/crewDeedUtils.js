"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadCrewForCaller = loadCrewForCaller;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * loadCrewForCaller
 * Shared guard for the crew deed/dissolution callables: authenticated caller,
 * caller's own crew (from the server-owned users.crew_id — never a client arg).
 */
async function loadCrewForCaller(request) {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const db = admin.firestore();
    const callerUid = request.auth.uid;
    const callerSnap = await db.collection('users').doc(callerUid).get();
    const crewId = callerSnap.data()?.crew_id || null;
    if (!crewId) {
        throw new https_1.HttpsError('failed-precondition', 'You are not in a crew.');
    }
    const crewRef = db.collection('crews').doc(crewId);
    const crewSnap = await crewRef.get();
    if (!crewSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Crew not found.');
    }
    return { db, callerUid, crewId, crewRef, crew: crewSnap.data() || {} };
}
//# sourceMappingURL=crewDeedUtils.js.map