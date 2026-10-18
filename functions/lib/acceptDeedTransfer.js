"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptDeedTransfer = void 0;
const https_1 = require("firebase-functions/v2/https");
const crewDeedUtils_1 = require("./crewDeedUtils");
/**
 * acceptDeedTransfer — HTTPS Callable Function
 * Purpose: The named recipient accepts an open (unexpired) deed offer.
 * Params: none
 */
exports.acceptDeedTransfer = (0, https_1.onCall)(async (request) => {
    const { callerUid, crewRef, crew } = await (0, crewDeedUtils_1.loadCrewForCaller)(request);
    const expiryMs = crew.expiry?.toMillis ? crew.expiry.toMillis() : 0;
    if (crew.handshake_status !== 'OFFERED' || crew.pending_recipient_id !== callerUid) {
        throw new https_1.HttpsError('failed-precondition', 'There is no deed offer for you.');
    }
    if (!expiryMs || Date.now() > expiryMs) {
        throw new https_1.HttpsError('deadline-exceeded', 'The deed offer has expired.');
    }
    await crewRef.update({ handshake_status: 'ACCEPTED' });
    return { success: true };
});
//# sourceMappingURL=acceptDeedTransfer.js.map