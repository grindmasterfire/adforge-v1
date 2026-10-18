import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { loadCrewForCaller } from './crewDeedUtils';

/**
 * cancelDeedTransfer — HTTPS Callable Function
 * Purpose: Founder withdraws a pending deed offer (OFFERED or ACCEPTED).
 * Params: none
 */
export const cancelDeedTransfer = onCall(async (request) => {
  const { callerUid, crewRef, crew } = await loadCrewForCaller(request);

  if (crew.founder_id !== callerUid) {
    throw new HttpsError('permission-denied', 'Only the Founder can cancel the deed offer.');
  }
  await crewRef.update({ handshake_status: 'NULL', pending_recipient_id: null, expiry: null });
  return { success: true };
});
