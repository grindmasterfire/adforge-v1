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
 * Purpose: Server-side atomic crew forging with server-side wallet deduction.
 */
exports.forgeNewCrew = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = request.auth.uid;
    const { name } = request.data;
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
        throw new https_1.HttpsError('invalid-argument', 'Missing or invalid crew name.');
    }
    const db = admin.firestore();
    const userRef = db.collection('users').doc(callerUid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new https_1.HttpsError('not-found', 'User document does not exist.');
    }
    const userData = userSnap.data() || {};
    const walletBalance = userData.wallet_balance || 0;
    const crewsForgedTotal = userData.crews_forged_total || 0;
    const power = userData.power || 0;
    const rawCost = 20000 + (crewsForgedTotal * 5000);
    const forgeCost = Math.floor(rawCost);
    if (walletBalance < forgeCost) {
        throw new https_1.HttpsError('failed-precondition', `PROTOCOL_VIOLATION: INSUFFICIENT_LIQUIDITY (${walletBalance}/${forgeCost})`);
    }
    const crewRef = db.collection('crews').doc();
    const transactionRef = userRef.collection('transactions').doc();
    const trimmedName = name.trim();
    const batch = db.batch();
    batch.set(crewRef, {
        name: trimmedName,
        founder_id: callerUid,
        handshake_status: 'NULL',
        pending_recipient_id: null,
        expiry: null,
        status: 'ACTIVE',
        members_count: 1,
        total_power: power,
        kings_count: 1,
        power_log: [{ power: power, ts: Date.now() }],
        modmin_count: 0
    });
    batch.update(userRef, {
        crew_id: crewRef.id,
        role: 'Founder',
        crews_forged_total: admin.firestore.FieldValue.increment(1),
        wallet_balance: admin.firestore.FieldValue.increment(-forgeCost)
    });
    batch.set(transactionRef, {
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        type: 'SYSTEM',
        delta: -forgeCost,
        message: `[CREW_FORGE] - CREW FORGED: ${trimmedName}`,
        ledger_impact: 'WALLET',
        settled: true
    });
    await batch.commit();
    return { success: true, crewId: crewRef.id };
});
//# sourceMappingURL=forgeNewCrew.js.map