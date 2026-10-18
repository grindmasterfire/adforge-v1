"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.leaveCrew = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * leaveCrew — HTTPS Callable Function
 * Purpose: Server-side crew exit. Replaces the client batch that wrote the
 * caller's role/crew_id and the crew's counters directly (role is locked by
 * rules, so it always failed; the crew-counter half was forgeable).
 * The Founder cannot leave — the deed must transfer or the crew dissolve first.
 * Params: none (caller UID from auth context)
 */
exports.leaveCrew = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const db = admin.firestore();
    const userRef = db.collection('users').doc(request.auth.uid);
    await db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
            throw new https_1.HttpsError('not-found', 'User profile not found.');
        }
        const user = userSnap.data() || {};
        const crewId = user.crew_id || null;
        if (!crewId) {
            throw new https_1.HttpsError('failed-precondition', 'You are not in a crew.');
        }
        const crewRef = db.collection('crews').doc(crewId);
        const crewSnap = await tx.get(crewRef);
        if (crewSnap.exists && crewSnap.data()?.founder_id === request.auth.uid) {
            throw new https_1.HttpsError('failed-precondition', 'The Founder must transfer the deed or dissolve the crew before leaving.');
        }
        const power = Math.max(0, Math.floor(user.power || 0));
        // Commissioned ranks hold a modmin seat that must be released on exit —
        // same set as crewModAction/bestowRank (Founder can't reach this line)
        const wasCommissioned = ['Mod', 'Admin'].includes(user.role || '');
        tx.update(userRef, {
            crew_id: null,
            clan_id: null, // clan membership is through the crew
            role: 'Acolyte',
            isKnight: false,
            isBannerman: false
        });
        if (crewSnap.exists) {
            tx.update(crewRef, {
                members_count: admin.firestore.FieldValue.increment(-1),
                total_power: admin.firestore.FieldValue.increment(-power),
                power_log: admin.firestore.FieldValue.arrayUnion({ power: -power, ts: Date.now() }),
                ...(wasCommissioned ? { modmin_count: admin.firestore.FieldValue.increment(-1) } : {})
            });
        }
    });
    return { success: true };
});
//# sourceMappingURL=leaveCrew.js.map