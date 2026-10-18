import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { loadCrewForCaller } from './crewDeedUtils';

/**
 * acceptDeedTransfer — HTTPS Callable Function
 * Purpose: The named recipient accepts an open (unexpired) deed offer.
 * Params: none
 */
export const acceptDeedTransfer = onCall(async (request) => {
  const { callerUid, crewRef, crew } = await loadCrewForCaller(request);

  const expiryMs = crew.expiry?.toMillis ? crew.expiry.toMillis() : 0;
  if (crew.handshake_status !== 'OFFERED' || crew.pending_recipient_id !== callerUid) {
    throw new HttpsError('failed-precondition', 'There is no deed offer for you.');
  }
  if (!expiryMs || Date.now() > expiryMs) {
    throw new HttpsError('deadline-exceeded', 'The deed offer has expired.');
  }

  await crewRef.update({ handshake_status: 'ACCEPTED' });
  return { success: true };
});
