import * as admin from 'firebase-admin';

/**
 * Privacy Canon: drum and window docs are readable by members, so they carry
 * only hashes. Who won is kept here, in draw_winners/{collection}_{drumId}
 * (server-only via firestore.rules), for the variance audit and support.
 */
export function drawWinnerRef(db: admin.firestore.Firestore, collection: string, drumId: string) {
  return db.collection('draw_winners').doc(`${collection}_${drumId}`);
}

export function drawWinnerRecord(collection: string, drumId: string, uid: string) {
  return { uid, collection, drum_id: drumId, closed_at: Date.now() };
}
