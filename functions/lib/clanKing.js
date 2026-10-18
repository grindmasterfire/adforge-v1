"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadKing = loadKing;
const https_1 = require("firebase-functions/v2/https");
/**
 * loadKing
 * A clan King is the Founder (deed holder) of a crew docked in that clan.
 * Returns the caller's profile and crew, or throws permission-denied.
 */
async function loadKing(tx, db, uid, clanId) {
    const user = (await tx.get(db.collection('users').doc(uid))).data();
    if (!user || user.role !== 'Founder' || user.clan_id !== clanId || !user.crew_id) {
        throw new https_1.HttpsError('permission-denied', 'Only a King of a docked crew can do this.');
    }
    const crewRef = db.collection('crews').doc(user.crew_id);
    const crew = (await tx.get(crewRef)).data();
    if (!crew || crew.founder_id !== uid || crew.clan_id !== clanId) {
        throw new https_1.HttpsError('permission-denied', 'Only a King of a docked crew can do this.');
    }
    return { user, crew, crewRef };
}
//# sourceMappingURL=clanKing.js.map