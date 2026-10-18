"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setCrewDissolution = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const crewDeedUtils_1 = require("./crewDeedUtils");
const DISSOLUTION_MS = 168 * 60 * 60 * 1000; // 7-day countdown per crew bylaws
/**
 * setCrewDissolution — HTTPS Callable Function
 * Purpose: Founder starts (dissolve: true) or aborts (dissolve: false) the
 * 168h crew dissolution countdown. Replaces a client crew-doc write.
 * Params: { dissolve: boolean }
 */
exports.setCrewDissolution = (0, https_1.onCall)(async (request) => {
    const { callerUid, crewRef, crew } = await (0, crewDeedUtils_1.loadCrewForCaller)(request);
    if (crew.founder_id !== callerUid) {
        throw new https_1.HttpsError('permission-denied', 'Only the Founder can start or abort dissolution.');
    }
    if (request.data?.dissolve === true) {
        await crewRef.update({
            status: 'DECOMMISSIONING',
            dissolution_expiry: admin.firestore.Timestamp.fromMillis(Date.now() + DISSOLUTION_MS)
        });
    }
    else {
        await crewRef.update({ status: 'ACTIVE', dissolution_expiry: null });
    }
    return { success: true };
});
//# sourceMappingURL=setCrewDissolution.js.map