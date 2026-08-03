"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startBreadloopSession = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized at load-time
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * startBreadloopSession
 * @deprecated — Canon: replaced by confirmBreadloopSeat in
 * Sprint 8 Pass 1. startBreadloopSession enforced per-user
 * solo sessions. confirmBreadloopSeat locks users into shared
 * group windows. Keep this function deployed until all clients
 * are confirmed migrated off it.
 *
 * Purpose: Validates 4-hour cooldown and daily session limit of 6, registers a new pending session document, and increments daily counter.
 * Params: None (reads caller context UID)
 * Returns: { sessionId: string }
 * Canon Reference: Breadloop V2 — 6 sessions/day, 4-hour cooldown enforced server-side.
 */
exports.startBreadloopSession = functions.https.onCall(async (data, context) => {
    // Enforce unauthenticated exclusion
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const uid = context.auth.uid;
    const db = admin.firestore();
    // Retrieve user document to inspect timers and quotas
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'User profile document not found.');
    }
    const userData = userSnap.data() || {};
    const lastBreadloopAt = userData.last_breadloop_at;
    const breadloopToday = userData.breadloop_today || 0;
    // 1. Cooldown constraint check (4 Hours)
    const COOLDOWN_MS = 4 * 60 * 60 * 1000;
    if (lastBreadloopAt) {
        const lastMs = lastBreadloopAt.toMillis ? lastBreadloopAt.toMillis() : new Date(lastBreadloopAt).getTime();
        const nextAvailableMs = lastMs + COOLDOWN_MS;
        if (Date.now() < nextAvailableMs) {
            const nextTimeStr = new Date(nextAvailableMs).toISOString();
            throw new functions.https.HttpsError('failed-precondition', `COOLDOWN_ACTIVE — next session available at ${nextTimeStr}`);
        }
    }
    // 2. Daily session capacity limit check (6 Sessions max per day)
    if (breadloopToday >= 6) {
        throw new functions.https.HttpsError('failed-precondition', 'DAILY_CAP_REACHED — resets at midnight UTC');
    }
    // Generate a new unique session identifier in /breadloop_sessions
    const sessionRef = db.collection('breadloop_sessions').doc();
    const sessionId = sessionRef.id;
    // Get current UTC date string YYYY-MM-DD
    const sessionDate = new Date().toISOString().split('T')[0];
    const batch = db.batch();
    // Write new sealed room pending document
    batch.set(sessionRef, {
        uid,
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        session_date: sessionDate,
        status: 'PENDING',
        pot_coins: 0,
        winner_uid: null,
        prize_coins: 0,
        platform_coins: 0
    });
    // Increment today's counter and set cooldown anchor on user profile document
    batch.update(userRef, {
        last_breadloop_at: admin.firestore.FieldValue.serverTimestamp(),
        breadloop_today: admin.firestore.FieldValue.increment(1)
    });
    await batch.commit();
    return { sessionId };
});
//# sourceMappingURL=breadloopStart.js.map