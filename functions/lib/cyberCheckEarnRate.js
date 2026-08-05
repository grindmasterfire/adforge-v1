"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkEarnRateAnomaly = checkEarnRateAnomaly;
const admin = require("firebase-admin");
const EARN_RATE_THRESHOLD = 50000;
const ONE_HOUR_MS = 60 * 60 * 1000;
/**
 * checkEarnRateAnomaly
 * V1 approximation: true delta-in-last-hour tracking needs a wallet_balance_at_last_check
 * field on the user doc, which doesn't exist yet. This proxies via last_earn_timestamp +
 * an absolute balance threshold instead.
 * Queries wallet_balance only (single inequality — Firestore auto-indexes this). Filtering
 * last_earn_timestamp in-memory rather than as a second where() clause avoids requiring a
 * composite index that doesn't exist, the same class of bug just patched in
 * officeTierClassifier.ts (a missing index there threw FAILED_PRECONDITION uncaught).
 */
async function checkEarnRateAnomaly(db) {
    const oneHourAgo = Date.now() - ONE_HOUR_MS;
    let snap;
    try {
        snap = await db.collection('users').where('wallet_balance', '>', EARN_RATE_THRESHOLD).get();
    }
    catch (err) {
        console.error('[CYBER_SENTINEL] Earn rate query failed:', err.message);
        return 0;
    }
    const flagged = snap.docs.filter(doc => {
        const lastEarn = doc.data().last_earn_timestamp;
        return typeof lastEarn === 'number' && lastEarn >= oneHourAgo;
    });
    if (flagged.length === 0)
        return 0;
    // Don't re-flag a uid that already has an open (reviewed: false) finding — otherwise
    // a persistently anomalous user gets a fresh doc every single hourly run, forever.
    let alreadyFlaggedUids = new Set();
    try {
        const openSnap = await db.collection('gembot_cyber_flags')
            .where('check_type', '==', 'EARN_RATE_ANOMALY')
            .where('reviewed', '==', false)
            .get();
        alreadyFlaggedUids = new Set(openSnap.docs.map(d => d.data().uid));
    }
    catch (err) {
        console.error('[CYBER_SENTINEL] Open earn-rate flags query failed:', err.message);
    }
    const newlyFlagged = flagged.filter(doc => !alreadyFlaggedUids.has(doc.id));
    if (newlyFlagged.length === 0)
        return 0;
    const batch = db.batch();
    newlyFlagged.forEach(doc => {
        const flagRef = db.collection('gembot_cyber_flags').doc();
        batch.set(flagRef, {
            uid: doc.id,
            check_type: 'EARN_RATE_ANOMALY',
            detected_at: admin.firestore.FieldValue.serverTimestamp(),
            wallet_balance: doc.data().wallet_balance || 0,
            reviewed: false
        });
    });
    await batch.commit();
    return newlyFlagged.length;
}
//# sourceMappingURL=cyberCheckEarnRate.js.map