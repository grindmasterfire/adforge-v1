import { HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

/**
 * assertNotBanned
 * Shared ban gate for every raffle entry point (seedRaffle, seedClanRaffle, joinRaffle).
 * Checks both ban mechanisms in this codebase: the per-user isBanned field (set via
 * clan/crew leadership boot-with-ban) and config/platform.banned_uids (set via the
 * Package 3 gembot strike-ladder auto-escalation). A user banned by either path is
 * blocked from all raffle economic actions. Neither mechanism was checked anywhere
 * before this — banned_uids was write-only.
 */
export async function assertNotBanned(
  db: admin.firestore.Firestore,
  uid: string,
  userData: admin.firestore.DocumentData
): Promise<void> {
  if (userData.isBanned === true) {
    throw new HttpsError('permission-denied', 'ACCOUNT_BANNED: This account is banned from platform actions.');
  }

  const platformSnap = await db.collection('config').doc('platform').get();
  const bannedUids: string[] = platformSnap.exists ? (platformSnap.data()?.banned_uids || []) : [];
  if (bannedUids.includes(uid)) {
    throw new HttpsError('permission-denied', 'ACCOUNT_BANNED: This account is banned from platform actions.');
  }
}
