import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { loadKing } from './clanKing';
import { severClan } from './clanSever';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * clanVoteDissolution — HTTPS Callable
 * Charter (Stability Shield): dissolving a clan needs 100% of docked Kings.
 * A YES is recorded; a single NO voids the whole ballot ("STABILITY
 * MAINTAINED"). When every docked King has said YES, the clan is severed.
 * Params: { clanId: string, vote: boolean }
 */
export const clanVoteDissolution = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  }
  const clanId = String(request.data?.clanId || '');
  const vote = request.data?.vote === true;
  if (!clanId) {
    throw new HttpsError('invalid-argument', 'clanId is required.');
  }
  const db = admin.firestore();
  const uid = request.auth.uid;
  const clanRef = db.collection('clans').doc(clanId);

  const outcome = await db.runTransaction(async (tx) => {
    await loadKing(tx, db, uid, clanId);
    const clan = (await tx.get(clanRef)).data();
    if (!clan || clan.status !== 'ACTIVE') {
      throw new HttpsError('failed-precondition', 'This clan is not active.');
    }
    if (!vote) {
      tx.update(clanRef, { dissolution_votes: {} });
      return 'STABILITY_MAINTAINED';
    }
    const docked = await tx.get(db.collection('crews').where('clan_id', '==', clanId));
    const kings = docked.docs.map(c => c.data().founder_id).filter(Boolean);
    const votes: Record<string, boolean> = { ...(clan.dissolution_votes || {}), [uid]: true };
    if (kings.every(k => votes[k] === true)) {
      tx.update(clanRef, { status: 'DISSOLVING', dissolution_votes: votes });
      return 'DISSOLVING';
    }
    tx.update(clanRef, { dissolution_votes: votes });
    return 'PENDING';
  });

  if (outcome === 'DISSOLVING') {
    await severClan(db, clanId, 'DISSOLVED');
    return { status: 'DISSOLVED' };
  }
  return { status: outcome };
});
