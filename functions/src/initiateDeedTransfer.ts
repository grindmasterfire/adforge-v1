import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { loadCrewForCaller } from './crewDeedUtils';

/**
 * initiateDeedTransfer — HTTPS Callable Function
 * Purpose: Founder offers the crew deed to a Council member of the same crew.
 * Opens a 24h handshake window. Replaces a client updateDoc on the crew doc.
 * Params: { recipientUid: string }
 */
export const initiateDeedTransfer = onCall(async (request) => {
  const { db, callerUid, crewId, crewRef, crew } = await loadCrewForCaller(request);
  const recipientUid: string = request.data?.recipientUid || '';

  if (crew.founder_id !== callerUid) {
    throw new HttpsError('permission-denied', 'Only the Founder can offer the deed.');
  }
  if (!recipientUid || recipientUid === callerUid) {
    throw new HttpsError('invalid-argument', 'A different recipient is required.');
  }

  const recipient = (await db.collection('users').doc(recipientUid).get()).data();
  // Recipient must sit on the crew's council: its officers (Sergeant/Admin/Mod),
  // or a member flagged is_council. Nothing ever set is_council, so the officer
  // ranks are the council in practice; without this no deed could ever move.
  const isCouncil = recipient?.is_council === true || ['Sergeant', 'Admin', 'Mod'].includes(recipient?.role);
  if (!recipient || recipient.crew_id !== crewId || !isCouncil) {
    throw new HttpsError('failed-precondition', 'Recipient must be an officer (Sergeant, Admin or Mod) of this crew.');
  }

  await crewRef.update({
    handshake_status: 'OFFERED',
    pending_recipient_id: recipientUid,
    expiry: admin.firestore.Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000)
  });
  return { success: true };
});
