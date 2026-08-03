"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordLivenessPassed = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * recordLivenessPassed
 * Purpose: Callable. Called by client after user passes the
 * liveness gauntlet. Updates the seat document so the window
 * close function knows this seat is valid for the raffle.
 * Params: { windowId: string }
 * Returns: { ok: boolean }
 * Canon Reference: Breadloop V2 — liveness pass recorded
 * server-side. Client cannot self-grant.
 */
exports.recordLivenessPassed = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Caller is not authenticated.');
    }
    const uid = context.auth.uid;
    const { windowId } = data;
    if (!windowId) {
        throw new functions.https.HttpsError('invalid-argument', 'windowId is required.');
    }
    const db = admin.firestore();
    const seatRef = db
        .collection('breadloop_windows')
        .doc(windowId)
        .collection('seats')
        .doc(uid);
    const seatSnap = await seatRef.get();
    if (!seatSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Seat not found for this window.');
    }
    // Mark liveness as passed — required for raffle eligibility
    await seatRef.update({ liveness_passed: true });
    return { ok: true };
});
//# sourceMappingURL=breadloopRecord.js.map