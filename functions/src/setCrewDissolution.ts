import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { loadCrewForCaller } from './crewDeedUtils';

const DISSOLUTION_MS = 168 * 60 * 60 * 1000; // 7-day countdown per crew bylaws

/**
 * setCrewDissolution — HTTPS Callable Function
 * Purpose: Founder starts (dissolve: true) or aborts (dissolve: false) the
 * 168h crew dissolution countdown. Replaces a client crew-doc write.
 * Params: { dissolve: boolean }
 */
export const setCrewDissolution = onCall(async (request) => {
  const { callerUid, crewRef, crew } = await loadCrewForCaller(request);

  if (crew.founder_id !== callerUid) {
    throw new HttpsError('permission-denied', 'Only the Founder can start or abort dissolution.');
  }
  if (request.data?.dissolve === true) {
    await crewRef.update({
      status: 'DECOMMISSIONING',
      dissolution_expiry: admin.firestore.Timestamp.fromMillis(Date.now() + DISSOLUTION_MS)
    });
  } else {
    await crewRef.update({ status: 'ACTIVE', dissolution_expiry: null });
  }
  return { success: true };
});
