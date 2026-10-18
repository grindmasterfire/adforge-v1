"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settleArrears = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// MULTIPLIER CALCULATION CONSTANTS
const SUMMIT_DIVISOR = 2.7143;
const SKY_LIMIT = 1.2625;
const STREAK_MAX_DELTA = 0.20;
const REF_MAX_DELTA = 0.25;
const CREW_MAX_DELTA = 0.2625;
const getStreakDelta = (days) => {
    if (days <= 2)
        return 0.00;
    if (days >= 6)
        return STREAK_MAX_DELTA;
    return (days - 2) * 0.05;
};
const getRefDelta = (networkPoints) => {
    return Math.min(REF_MAX_DELTA, networkPoints / 40000);
};
const getCrewDelta = (rollingPower) => {
    return Math.min(CREW_MAX_DELTA, 0.05 + (rollingPower / 16000000)); // Canon: base 0.05 fires on crew dock + scales to 0.2625 at 16M rolling power
};
const calculateSummitMultiplier = (days, refPoints, crewPower) => {
    const ds = getStreakDelta(days);
    const dr = getRefDelta(refPoints);
    const dc = getCrewDelta(crewPower);
    const totalDelta = ds + dr + dc;
    const bonus = totalDelta / SUMMIT_DIVISOR;
    return Math.min(SKY_LIMIT, 1.00 + bonus);
};
/**
 * settleArrears: Server-side escrow settlement with canonical multiplier calculation.
 * Closes multiplier manipulation vulnerability — client never touches wallet_balance.
 * Pattern: mirrors executeMilestoneHandshake (Sprint 14).
 */
exports.settleArrears = (0, https_1.onCall)(async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'USER_AUTH_REQUIRED');
    }
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    try {
        // 1. READ USER DOCUMENT FOR MULTIPLIER INPUTS
        const userSnap = await userRef.get();
        if (!userSnap.exists) {
            throw new https_1.HttpsError('not-found', 'USER_RECORD_NOT_FOUND');
        }
        const userData = userSnap.data();
        const streak = userData?.streak || 0;
        const referral_points = userData?.referral_points || 0;
        const crew_id = userData?.crew_id || null;
        // 2. CALCULATE ROLLING CREW POWER (30-DAY WINDOW)
        let crewPower = 0;
        if (crew_id) {
            const crewSnap = await db.collection('crews').doc(crew_id).get();
            if (crewSnap.exists) {
                const crewData = crewSnap.data();
                const powerLog = crewData?.power_log || [];
                const limit = Date.now() - 2592000000; // 30 days in ms
                const power_last_30d = powerLog
                    .filter((entry) => entry.ts >= limit)
                    .reduce((sum, entry) => sum + entry.power, 0);
                crewPower = powerLog.length > 0 ? Math.max(0, power_last_30d) : (crewData?.total_power || 0);
            }
        }
        // 3. CALCULATE SERVER-SIDE MULTIPLIER
        const serverMultiplier = calculateSummitMultiplier(streak, referral_points, crewPower);
        // 4. QUERY ELIGIBLE ESCROW TRANSACTIONS (>24 HOURS OLD, UNSETTLED)
        const threshold = Date.now() - 86400000;
        const transSnap = await db.collection('users').doc(uid).collection('transactions')
            .where('ledger_impact', '==', 'ESCROW')
            .where('settled', '==', false)
            .get();
        // Only escrow entries a Cloud Function wrote may settle. Clients are denied
        // transaction creates in firestore.rules; this type allow-list is the second
        // lock, so a forged ESCROW row can never be paid out even if a rule regresses.
        const SERVER_ESCROW_TYPES = ['ADGEM_OFFERWALL'];
        // Never settle more than the escrow the server actually credited.
        let remainingEscrow = Math.max(0, Math.floor(userData?.escrow_balance || 0));
        const eligible = transSnap.docs.filter(doc => {
            const d = doc.data();
            const ts = d.timestamp?.toMillis?.() || 0;
            const base = Math.floor(Number(d.delta) || 0);
            if (ts >= threshold || !SERVER_ESCROW_TYPES.includes(d.type) || base <= 0 || base > remainingEscrow) {
                return false;
            }
            remainingEscrow -= base;
            return true;
        });
        if (eligible.length === 0) {
            return { settled: 0, totalBase: 0, totalBuffed: 0 };
        }
        // 5. BATCH WRITE SETTLEMENT
        let batch = db.batch();
        let counter = 0;
        let totalBase = 0;
        let totalBuffed = 0;
        for (const trans of eligible) {
            const base = Math.floor(Number(trans.data().delta) || 0);
            const finalTotal = Math.floor(base * serverMultiplier);
            totalBase += base;
            totalBuffed += finalTotal;
            batch.update(userRef, {
                escrow_balance: admin.firestore.FieldValue.increment(-base),
                wallet_balance: admin.firestore.FieldValue.increment(finalTotal)
            });
            batch.update(trans.ref, { settled: true });
            batch.set(db.collection('users').doc(uid).collection('transactions').doc(), {
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                type: 'SETTLEMENT',
                delta: finalTotal,
                message: `ARREARS SETTLED: ${base} + ${finalTotal - base} BUFF APPLIED.`,
                ledger_impact: 'WALLET',
                settled: true
            });
            counter++;
            if (counter >= 400) {
                await batch.commit();
                batch = db.batch();
                counter = 0;
            }
        }
        if (counter > 0) {
            await batch.commit();
        }
        console.log(`[ SETTLE_ARREARS_COMPLETE | UID ${uid} | SETTLED ${eligible.length} | BASE ${totalBase} | BUFFED ${totalBuffed} ]`);
        return { settled: eligible.length, totalBase, totalBuffed };
    }
    catch (error) {
        console.error(`[ SETTLE_ARREARS_FAULT | UID ${uid} ]`, error);
        throw new https_1.HttpsError('internal', error.message || 'SETTLEMENT_FAULT');
    }
});
//# sourceMappingURL=settleArrears.js.map