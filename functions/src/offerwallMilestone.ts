import { onCall, HttpsError } from "firebase-functions/v2/https";

/**
 * executeMilestoneHandshake — RETIRED
 * It debited 4,000-16,000 wallet coins for a "milestone offer" and delivered
 * nothing in return, and no screen called it. Kept as a refusing stub (not
 * deleted) so the live endpoint stops taking coins without a destructive
 * function deletion; remove the export once the deployed copy is deleted.
 */
export const executeMilestoneHandshake = onCall(async () => {
  throw new HttpsError("failed-precondition", "Milestone offers are retired.");
});
