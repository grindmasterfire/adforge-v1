"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.forgeNewCrew = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * forgeNewCrew callable function
 * Purpose: Server-side crew forging. Gated on power, not coins: the founder
 * needs 20,000 power + 5,000 per crew they forged before (matches CrewForge.tsx).
 * Power is a threshold, not spent, and no coins are charged.
 */
exports.forgeNewCrew = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = request.auth.uid;
    const { name } = request.data || {};
    // Identity fields from the forge lab, length-capped and validated here
    const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
    const hex = (v, dflt) => (typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v) ? v : dflt);
    const identity = {
        motto: clip(request.data?.motto, 60),
        manifesto: clip(request.data?.manifesto, 8000),
        emblem: clip(request.data?.emblem, 400),
        hue1: hex(request.data?.hue1, '#39FF14'),
        hue2: hex(request.data?.hue2, '#FF00FF')
    };
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
        throw new https_1.HttpsError('invalid-argument', 'Missing or invalid crew name.');
    }
    const trimmedName = name.trim().slice(0, 40); // display-safe cap
    const db = admin.firestore();
    const userRef = db.collection('users').doc(callerUid);
    const crewRef = db.collection('crews').doc();
    // Transaction: the already-in-a-crew check and the crew_id write must be
    // atomic, or two concurrent calls could forge two crews for one founder.
    await db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
            throw new https_1.HttpsError('not-found', 'User document does not exist.');
        }
        const userData = userSnap.data() || {};
        if (userData.crew_id) {
            throw new https_1.HttpsError('failed-precondition', 'You are already in a crew.');
        }
        const crewsForgedTotal = userData.crews_forged_total || 0;
        const power = Math.max(0, Math.floor(userData.power || 0));
        const requiredPower = 20000 + (crewsForgedTotal * 5000);
        if (power < requiredPower) {
            throw new https_1.HttpsError('failed-precondition', `INSUFFICIENT_POWER (${power.toLocaleString()}/${requiredPower.toLocaleString()})`);
        }
        tx.set(crewRef, {
            name: trimmedName,
            ...identity,
            founder_id: callerUid,
            handshake_status: 'NULL',
            pending_recipient_id: null,
            expiry: null,
            status: 'ACTIVE',
            members_count: 1,
            // Crew Delta runs on production banked while docked (30-day rolling), so a
            // new crew starts empty; the founder's past Power opened the gate, nothing more
            total_power: 0,
            kings_count: 1,
            power_log: [],
            modmin_count: 0
        });
        tx.update(userRef, {
            crew_id: crewRef.id,
            role: 'Founder',
            crews_forged_total: admin.firestore.FieldValue.increment(1)
        });
    });
    return { success: true, crewId: crewRef.id };
});
//# sourceMappingURL=forgeNewCrew.js.map