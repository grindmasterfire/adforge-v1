"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkCoordinatedFlagAttack = checkCoordinatedFlagAttack;
const admin = require("firebase-admin");
const ONE_HOUR_MS = 60 * 60 * 1000;
const ROLLING_WINDOW_MS = 10 * 60 * 1000;
const BRIGADE_THRESHOLD = 3;
/**
 * checkCoordinatedFlagAttack
 * Coordinated flag attacks suppress legitimate members via mass-flagging. This check
 * detects brigading patterns before the cumulative 10-flag removal threshold is reached.
 * gembot_community_flags is a flat collection (not nested under world_wall), so this is
 * a single-inequality query — no composite index required.
 */
async function checkCoordinatedFlagAttack(db) {
    const since = admin.firestore.Timestamp.fromMillis(Date.now() - ONE_HOUR_MS);
    let snap;
    try {
        snap = await db.collection('gembot_community_flags').where('timestamp', '>=', since).get();
    }
    catch (err) {
        console.error('[CYBER_SENTINEL] Coordinated flag query failed:', err.message);
        return 0;
    }
    const byTarget = new Map();
    snap.docs.forEach(doc => {
        const data = doc.data();
        const targetUid = data.targetUid;
        const flaggerUid = data.flaggerUid;
        if (!targetUid || !flaggerUid)
            return;
        const ts = typeof data.timestamp?.toMillis === 'function' ? data.timestamp.toMillis() : 0;
        if (!byTarget.has(targetUid))
            byTarget.set(targetUid, []);
        byTarget.get(targetUid).push({ flaggerUid, ts });
    });
    const batch = db.batch();
    let flaggedCount = 0;
    byTarget.forEach((flags, targetUid) => {
        flags.sort((a, b) => a.ts - b.ts);
        // Slide a 10-minute window across this target's flags looking for 3+ distinct flaggers.
        for (let i = 0; i < flags.length; i++) {
            const windowEnd = flags[i].ts + ROLLING_WINDOW_MS;
            const windowFlaggers = new Set();
            for (let j = i; j < flags.length && flags[j].ts <= windowEnd; j++) {
                windowFlaggers.add(flags[j].flaggerUid);
            }
            if (windowFlaggers.size >= BRIGADE_THRESHOLD) {
                const flagRef = db.collection('gembot_cyber_flags').doc();
                batch.set(flagRef, {
                    uid: targetUid,
                    check_type: 'COORDINATED_FLAG_ATTACK',
                    detected_at: admin.firestore.FieldValue.serverTimestamp(),
                    flagger_uids: Array.from(windowFlaggers),
                    reviewed: false
                });
                flaggedCount++;
                break; // one flag per target per run is enough
            }
        }
    });
    if (flaggedCount > 0)
        await batch.commit();
    return flaggedCount;
}
//# sourceMappingURL=cyberCheckCoordinatedFlags.js.map