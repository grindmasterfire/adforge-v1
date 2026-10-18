"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeMilestoneHandshake = void 0;
const https_1 = require("firebase-functions/v2/https");
/**
 * executeMilestoneHandshake — RETIRED
 * It debited 4,000-16,000 wallet coins for a "milestone offer" and delivered
 * nothing in return, and no screen called it. Kept as a refusing stub (not
 * deleted) so the live endpoint stops taking coins without a destructive
 * function deletion; remove the export once the deployed copy is deleted.
 */
exports.executeMilestoneHandshake = (0, https_1.onCall)(async () => {
    throw new https_1.HttpsError("failed-precondition", "Milestone offers are retired.");
});
//# sourceMappingURL=offerwallMilestone.js.map