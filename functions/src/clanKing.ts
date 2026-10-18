import { HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

/**
 * loadKing
 * A clan King is the Founder (deed holder) of a crew docked in that clan.
 * Returns the caller's profile and crew, or throws permission-denied.
 */
export async function loadKing(tx: admin.firestore.Transaction, db: admin.firestore.Firestore, uid: string, clanId: string) {
  const user = (await tx.get(db.collection('users').doc(uid))).data();
  if (!user || user.role !== 'Founder' || user.clan_id !== clanId || !user.crew_id) {
    throw new HttpsError('permission-denied', 'Only a King of a docked crew can do this.');
  }
  const crewRef = db.collection('crews').doc(user.crew_id);
  const crew = (await tx.get(crewRef)).data();
  if (!crew || crew.founder_id !== uid || crew.clan_id !== clanId) {
    throw new HttpsError('permission-denied', 'Only a King of a docked crew can do this.');
  }
  return { user, crew, crewRef };
}
