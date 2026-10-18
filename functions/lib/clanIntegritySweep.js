"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanIntegritySweep = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const clanSever_1 = require("./clanSever");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * clanIntegritySweep — hourly
 * Charter (Severance Fail-Safe): a clan whose INTEGRITY_WARNING has run its
 * full 168 hours without a 4th crew docking is severed. The clock cannot be
 * paused; docking a 4th crew (voteOnClanApplication) is the only thing that
 * clears it.
 */
exports.clanIntegritySweep = (0, scheduler_1.onSchedule)('every 60 minutes', async () => {
    const db = admin.firestore();
    const expired = await db.collection('clans')
        .where('integrity_warning_at', '<=', Date.now() - clanSever_1.INTEGRITY_GRACE_MS)
        .get();
    for (const doc of expired.docs) {
        const clan = doc.data();
        if (clan.status !== 'ACTIVE' || (clan.activeCrews || 0) >= clanSever_1.CLAN_QUORUM)
            continue;
        await (0, clanSever_1.severClan)(db, doc.id, 'SEVERED');
        console.log(`[ CLAN_SEVERED | ${doc.id} | 168H INTEGRITY WINDOW EXPIRED ]`);
    }
});
//# sourceMappingURL=clanIntegritySweep.js.map