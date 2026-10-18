"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sealDeed = void 0;
const https_1 = require("firebase-functions/v2/https");
const crewDeedUtils_1 = require("./crewDeedUtils");
/**
 * sealDeed — HTTPS Callable Function
 * Purpose: Founder completes an ACCEPTED handshake: the deed and the Founder
 * role move to the recipient, the old Founder becomes an Acolyte. Replaces a
 * client batch that wrote role on two user docs (always rejected by rules).
 * Params: none
 */
exports.sealDeed = (0, https_1.onCall)(async (request) => {
    const { db, callerUid, crewId, crewRef } = await (0, crewDeedUtils_1.loadCrewForCaller)(request);
    await db.runTransaction(async (tx) => {
        // Re-read inside the transaction so a cancel/second seal can't race this one
        const crew = (await tx.get(crewRef)).data() || {};
        const recipientUid = crew.pending_recipient_id || '';
        const expiryMs = crew.expiry?.toMillis ? crew.expiry.toMillis() : 0;
        if (crew.founder_id !== callerUid) {
            throw new https_1.HttpsError('permission-denied', 'Only the Founder can seal the deed.');
        }
        if (crew.handshake_status !== 'ACCEPTED' || !recipientUid) {
            throw new https_1.HttpsError('failed-precondition', 'The recipient has not accepted the deed.');
        }
        if (!expiryMs || Date.now() > expiryMs) {
            throw new https_1.HttpsError('deadline-exceeded', 'The deed offer has expired.');
        }
        const recipientRef = db.collection('users').doc(recipientUid);
        const recipient = (await tx.get(recipientRef)).data();
        if (!recipient || recipient.crew_id !== crewId) {
            throw new https_1.HttpsError('failed-precondition', 'The recipient is no longer in this crew.');
        }
        tx.update(crewRef, { founder_id: recipientUid, handshake_status: 'NULL', pending_recipient_id: null, expiry: null });
        tx.update(db.collection('users').doc(callerUid), { role: 'Acolyte' });
        tx.update(recipientRef, { role: 'Founder' });
    });
    return { success: true };
});
//# sourceMappingURL=sealDeed.js.map