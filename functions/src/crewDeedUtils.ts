import { HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * loadCrewForCaller
 * Shared guard for the crew deed/dissolution callables: authenticated caller,
 * caller's own crew (from the server-owned users.crew_id — never a client arg).
 */
export async function loadCrewForCaller(request: { auth?: { uid: string } }) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  }
  const db = admin.firestore();
  const callerUid = request.auth.uid;
  const callerSnap = await db.collection('users').doc(callerUid).get();
  const crewId: string | null = callerSnap.data()?.crew_id || null;
  if (!crewId) {
    throw new HttpsError('failed-precondition', 'You are not in a crew.');
  }
  const crewRef = db.collection('crews').doc(crewId);
  const crewSnap = await crewRef.get();
  if (!crewSnap.exists) {
    throw new HttpsError('not-found', 'Crew not found.');
  }
  return { db, callerUid, crewId, crewRef, crew: crewSnap.data() || {} };
}
