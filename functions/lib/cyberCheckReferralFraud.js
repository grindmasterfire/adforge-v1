"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkReferralFraudLoop = checkReferralFraudLoop;
const admin = require("firebase-admin");
/**
 * checkReferralFraudLoop
 * V1 detects direct A→B→A loops only. Extended network loop detection (A→B→C→A) is a
 * V2 item requiring graph traversal.
 */
async function checkReferralFraudLoop(db) {
    let snap;
    try {
        snap = await db.collection('users').where('referred_by', '!=', null).get();
    }
    catch (err) {
        console.error('[CYBER_SENTINEL] Referral fraud query failed:', err.message);
        return 0;
    }
    const referredByMap = new Map();
    snap.docs.forEach(doc => {
        const referredBy = doc.data().referred_by;
        if (typeof referredBy === 'string' && referredBy) {
            referredByMap.set(doc.id, referredBy);
        }
    });
    // Don't re-flag a pair that already has an open (reviewed: false) finding — otherwise
    // an unresolved loop gets a fresh doc every single hourly run, forever.
    let alreadyFlaggedPairs = new Set();
    try {
        const openSnap = await db.collection('gembot_cyber_flags')
            .where('check_type', '==', 'REFERRAL_FRAUD_LOOP')
            .where('reviewed', '==', false)
            .get();
        alreadyFlaggedPairs = new Set(openSnap.docs.map(d => [d.data().uid, d.data().second_uid].sort().join(':')));
    }
    catch (err) {
        console.error('[CYBER_SENTINEL] Open referral-loop flags query failed:', err.message);
    }
    const seenPairs = new Set();
    const batch = db.batch();
    let flaggedCount = 0;
    referredByMap.forEach((referrerUid, uid) => {
        if (referredByMap.get(referrerUid) !== uid)
            return;
        // A referred B, B referred A — direct loop. Dedupe so each pair is flagged once
        // (the map naturally visits both A→B and B→A).
        const pairKey = [uid, referrerUid].sort().join(':');
        if (seenPairs.has(pairKey) || alreadyFlaggedPairs.has(pairKey))
            return;
        seenPairs.add(pairKey);
        const flagRef = db.collection('gembot_cyber_flags').doc();
        batch.set(flagRef, {
            uid,
            second_uid: referrerUid,
            check_type: 'REFERRAL_FRAUD_LOOP',
            detected_at: admin.firestore.FieldValue.serverTimestamp(),
            reviewed: false
        });
        flaggedCount++;
    });
    if (flaggedCount > 0)
        await batch.commit();
    return flaggedCount;
}
//# sourceMappingURL=cyberCheckReferralFraud.js.map