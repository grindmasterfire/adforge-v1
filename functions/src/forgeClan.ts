import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * forgeClan — HTTPS Callable Function
 * Purpose: A crew Founder spends power to found a clan with their crew as the
 * first member. Replaces a client batch that tried to debit its own power
 * (locked → always failed) and wrote clan/crew docs directly.
 * Cost: 50,000 + 10,000 per clan previously forged (power, not coins).
 * Params: { name: string }
 */
export const forgeClan = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  }
  const name = String(request.data?.name || '').trim().slice(0, 40);
  if (!name) {
    throw new HttpsError('invalid-argument', 'A clan name is required.');
  }

  const db = admin.firestore();
  const uid = request.auth.uid;
  const userRef = db.collection('users').doc(uid);
  const clanRef = db.collection('clans').doc();

  await db.runTransaction(async (tx) => {
    const user = (await tx.get(userRef)).data();
    if (!user || user.role !== 'Founder' || !user.crew_id) {
      throw new HttpsError('permission-denied', 'Only a crew Founder can forge a clan.');
    }
    const crewRef = db.collection('crews').doc(user.crew_id);
    const crew = (await tx.get(crewRef)).data();
    if (!crew || crew.founder_id !== uid) {
      throw new HttpsError('permission-denied', 'You must hold your crew\'s deed.');
    }
    if (user.clan_id || crew.clan_id) {
      throw new HttpsError('failed-precondition', 'Your crew is already in a clan.');
    }
    const cost = 50000 + (user.clans_forged_total || 0) * 10000;
    if ((user.power || 0) < cost) {
      throw new HttpsError('failed-precondition', `INSUFFICIENT_POWER (${user.power || 0}/${cost})`);
    }

    // Every member of the founding crew joins the clan, not just the Founder
    const members = await tx.get(db.collection('users').where('crew_id', '==', user.crew_id));

    tx.set(clanRef, {
      name,
      founder_uid: uid,
      status: 'ACTIVE',
      member_crews: [user.crew_id],
      activeCrews: 1,
      created_at: admin.firestore.FieldValue.serverTimestamp(),
      council_seats: {}
    });
    tx.update(crewRef, { clan_id: clanRef.id });
    members.docs.forEach(m => tx.update(m.ref, { clan_id: clanRef.id }));
    tx.update(userRef, {
      power: admin.firestore.FieldValue.increment(-cost),
      clans_forged_total: admin.firestore.FieldValue.increment(1)
    });
    tx.set(userRef.collection('transactions').doc(), {
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      type: 'SYSTEM',
      delta: -cost,
      message: `[CLAN_FORGE] - CLAN FORGED: ${name}`,
      ledger_impact: 'POWER',
      settled: true
    });
  });

  return { success: true, clanId: clanRef.id };
});
