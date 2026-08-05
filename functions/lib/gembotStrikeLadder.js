"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyStrikeLadder = applyStrikeLadder;
const admin = require("firebase-admin");
const littleGemForensics_1 = require("./littleGemForensics");
const PII_MUTE_MS = 86400000; // 24h
const SE_BOOT_MS = 259200000; // 72h
const FOUNDER_FLAG_THRESHOLD = 3;
const PERMANENT_BAN_THRESHOLD = 5;
/**
 * applyStrikeLadder
 * Transactional read-decide-write on the violating user's strike counter — closes a
 * race condition present in the prior non-transactional version, where two concurrent
 * violations could both read the same stale count and both under-count, silently
 * missing a threshold crossing. Low-stakes for a mute, high-stakes for a missed
 * permanent ban, so this path is now atomic.
 * Ladder (>= semantics, matching this file's existing single-threshold style):
 *   1: warning only — handled by the caller's unconditional notification write.
 *   2: mute (PII, 24h) / boot (SOCIAL_ENGINEERING, 72h).
 *   3+: Founder review flag to gembot_auto_flags on every violation from here on,
 *       plus the mute/boot keeps re-applying (already covered by the >=2 branch).
 *   5+: permanent ban — UID added to config/platform banned_uids array. Law
 *       enforcement referral flag written to the forensic log. This action is
 *       irreversible server-side. Write-only this package — no enforcement
 *       checkpoint reads banned_uids yet, matching the existing (also unenforced)
 *       isBanned field pattern elsewhere in the app.
 */
async function applyStrikeLadder(db, userRef, authorUid, postId, boardId, violationType) {
    const violationField = violationType === 'PII' ? 'pii_violations' : 'social_engineering_violations';
    const expiryField = violationType === 'PII' ? 'room_mute_expiry' : 'room_boot_expiry';
    const expiryDurationMs = violationType === 'PII' ? PII_MUTE_MS : SE_BOOT_MS;
    const strikeCount = await db.runTransaction(async (txn) => {
        const userSnap = await txn.get(userRef);
        const userData = userSnap.data() || {};
        const newCount = (userData[violationField] || 0) + 1;
        const update = { [violationField]: newCount };
        if (newCount >= 2) {
            update[expiryField] = Date.now() + expiryDurationMs;
        }
        txn.update(userRef, update);
        return newCount;
    });
    if (strikeCount >= FOUNDER_FLAG_THRESHOLD) {
        await db.collection('gembot_auto_flags').add({
            uid: authorUid,
            postId,
            violation_type: violationType,
            board: boardId,
            strike_count: strikeCount,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            reviewed: false
        });
    }
    if (strikeCount >= PERMANENT_BAN_THRESHOLD) {
        await db.collection('config').doc('platform').set({
            banned_uids: admin.firestore.FieldValue.arrayUnion(authorUid)
        }, { merge: true });
        // No single "message" drives a strike-ladder ban, unlike the hotline forensic log —
        // hash postId as the record identifier instead of message content.
        await (0, littleGemForensics_1.writeForensicLog)(db, authorUid, postId, violationType === 'PII' ? 'PII_ESCALATION' : 'SE_ESCALATION', `${violationType}_${strikeCount}_STRIKES`, 'WORLD_WALL');
    }
}
//# sourceMappingURL=gembotStrikeLadder.js.map