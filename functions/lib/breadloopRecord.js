"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordLivenessPassed = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const streak_1 = require("./streak");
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
exports.recordLivenessPassed = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Caller is not authenticated.');
    }
    const uid = request.auth.uid;
    const { windowId } = request.data;
    if (!windowId) {
        throw new https_1.HttpsError('invalid-argument', 'windowId is required.');
    }
    const db = admin.firestore();
    const seatRef = db
        .collection('breadloop_windows')
        .doc(windowId)
        .collection('seats')
        .doc(uid);
    const seatSnap = await seatRef.get();
    if (!seatSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Seat not found for this window.');
    }
    // Repeat calls must not mint a second AMOE ticket
    if (seatSnap.data()?.liveness_passed === true) {
        return { ok: true };
    }
    // The check opens slot 3 of 5 (120s into the 5 x 60s show), which starts at
    // window_end (curtain). Accept 90s-330s after curtain (30s slack for phone clock skew): the client may launch
    // the show up to 3 min late (CLIENT_SHOW_GRACE_MS), the check lands 120s into
    // it plus up to 15s to answer, and closeBreadloopWindow draws at 6 min.
    const windowSnap = await db.collection('breadloop_windows').doc(windowId).get();
    const windowData = windowSnap.data();
    const curtainMs = windowData?.window_end?.toMillis ? windowData.window_end.toMillis() : 0;
    const sinceCurtain = Date.now() - curtainMs;
    if (!curtainMs || windowData?.status !== 'OPEN') {
        throw new https_1.HttpsError('failed-precondition', 'This Breadloop is not running.');
    }
    if (sinceCurtain < 90 * 1000 || sinceCurtain > 330 * 1000) {
        throw new https_1.HttpsError('failed-precondition', 'Liveness check is outside the show window.');
    }
    // One transaction: liveness mark, daily streak and the AMOE receipt land
    // together, and a concurrent repeat call can't write a second receipt.
    const userRef = db.collection('users').doc(uid);
    await db.runTransaction(async (tx) => {
        const [freshSeat, userSnap] = await Promise.all([tx.get(seatRef), tx.get(userRef)]);
        if (freshSeat.data()?.liveness_passed === true)
            return;
        // Mark liveness as passed — required for raffle eligibility
        tx.update(seatRef, { liveness_passed: true });
        // A completed Breadloop session is the daily ritual that keeps the streak
        // (canon). This is the only place the streak can move.
        const streak = userSnap.exists ? (0, streak_1.nextStreak)(userSnap.data() || {}, Date.now()) : null;
        if (streak !== null) {
            tx.update(userRef, { streak, last_ritual: firestore_1.FieldValue.serverTimestamp() });
        }
        // AMOE ticket receipt — delta 0: the ticket is free; the pot is ad-funded.
        // Shaped as AcolyteTransaction so it renders in ForensicReceipts.tsx.
        tx.set(userRef.collection('transactions').doc(), {
            type: 'AMOE_TICKET',
            timestamp: firestore_1.FieldValue.serverTimestamp(),
            delta: 0,
            message: 'Free AMOE ticket — Breadloop liveness confirmed',
            ledger_impact: 'WALLET',
            settled: true,
            window_id: windowId
        });
    });
    return { ok: true };
});
//# sourceMappingURL=breadloopRecord.js.map