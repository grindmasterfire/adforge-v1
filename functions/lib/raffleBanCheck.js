"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertNotBanned = assertNotBanned;
const https_1 = require("firebase-functions/v2/https");
/**
 * assertNotBanned
 * Shared ban gate for every raffle entry point (seedRaffle, seedClanRaffle, joinRaffle).
 * Checks both ban mechanisms in this codebase: the per-user isBanned field (set via
 * clan/crew leadership boot-with-ban) and config/platform.banned_uids (set via the
 * Package 3 gembot strike-ladder auto-escalation). A user banned by either path is
 * blocked from all raffle economic actions. Neither mechanism was checked anywhere
 * before this — banned_uids was write-only.
 */
async function assertNotBanned(db, uid, userData) {
    if (userData.isBanned === true) {
        throw new https_1.HttpsError('permission-denied', 'ACCOUNT_BANNED: This account is banned from platform actions.');
    }
    const platformSnap = await db.collection('config').doc('platform').get();
    const bannedUids = platformSnap.exists ? (platformSnap.data()?.banned_uids || []) : [];
    if (bannedUids.includes(uid)) {
        throw new https_1.HttpsError('permission-denied', 'ACCOUNT_BANNED: This account is banned from platform actions.');
    }
}
//# sourceMappingURL=raffleBanCheck.js.map