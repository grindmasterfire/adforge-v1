"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordRitual = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const DAY_MS = 24 * 60 * 60 * 1000;
const RESET_MS = 2 * DAY_MS; // 48h without a ritual breaks the streak
/**
 * recordRitual — HTTPS Callable Function
 * Purpose: Server-owned daily streak. streak feeds settleArrears' multiplier,
 * so the client may never write it. Counts at most one ritual per UTC day:
 * same day → no-op, within 48h → +1, longer gap (or first ever) → reset to 1.
 * Params: none (caller UID from auth context)
 */
exports.recordRitual = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const db = admin.firestore();
    const userRef = db.collection('users').doc(request.auth.uid);
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(userRef);
        if (!snap.exists) {
            throw new https_1.HttpsError('not-found', 'User profile not found.');
        }
        const data = snap.data() || {};
        const now = Date.now();
        const lastMs = data.last_ritual?.toMillis ? data.last_ritual.toMillis() : 0;
        // Already counted today (UTC) — idempotent, so repeat calls can't farm streak
        if (lastMs && Math.floor(lastMs / DAY_MS) === Math.floor(now / DAY_MS)) {
            return { streak: data.streak || 0, counted: false };
        }
        const streak = lastMs && now - lastMs <= RESET_MS ? (data.streak || 0) + 1 : 1;
        tx.update(userRef, {
            streak,
            last_ritual: admin.firestore.FieldValue.serverTimestamp()
        });
        return { streak, counted: true };
    });
});
//# sourceMappingURL=recordRitual.js.map