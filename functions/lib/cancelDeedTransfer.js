"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelDeedTransfer = void 0;
const https_1 = require("firebase-functions/v2/https");
const crewDeedUtils_1 = require("./crewDeedUtils");
/**
 * cancelDeedTransfer — HTTPS Callable Function
 * Purpose: Founder withdraws a pending deed offer (OFFERED or ACCEPTED).
 * Params: none
 */
exports.cancelDeedTransfer = (0, https_1.onCall)(async (request) => {
    const { callerUid, crewRef, crew } = await (0, crewDeedUtils_1.loadCrewForCaller)(request);
    if (crew.founder_id !== callerUid) {
        throw new https_1.HttpsError('permission-denied', 'Only the Founder can cancel the deed offer.');
    }
    await crewRef.update({ handshake_status: 'NULL', pending_recipient_id: null, expiry: null });
    return { success: true };
});
//# sourceMappingURL=cancelDeedTransfer.js.map