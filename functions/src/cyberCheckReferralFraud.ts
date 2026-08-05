import * as admin from 'firebase-admin';

/**
 * checkReferralFraudLoop
 * V1 detects direct A→B→A loops only. Extended network loop detection (A→B→C→A) is a
 * V2 item requiring graph traversal.
 */
export async function checkReferralFraudLoop(db: admin.firestore.Firestore): Promise<number> {
  let snap: admin.firestore.QuerySnapshot;
  try {
    snap = await db.collection('users').where('referred_by', '!=', null).get();
  } catch (err: any) {
    console.error('[CYBER_SENTINEL] Referral fraud query failed:', err.message);
    return 0;
  }

  const referredByMap = new Map<string, string>();
  snap.docs.forEach(doc => {
    const referredBy = doc.data().referred_by;
    if (typeof referredBy === 'string' && referredBy) {
      referredByMap.set(doc.id, referredBy);
    }
  });

  // Don't re-flag a pair that already has an open (reviewed: false) finding — otherwise
  // an unresolved loop gets a fresh doc every single hourly run, forever.
  let alreadyFlaggedPairs = new Set<string>();
  try {
    const openSnap = await db.collection('gembot_cyber_flags')
      .where('check_type', '==', 'REFERRAL_FRAUD_LOOP')
      .where('reviewed', '==', false)
      .get();
    alreadyFlaggedPairs = new Set(
      openSnap.docs.map(d => [d.data().uid, d.data().second_uid].sort().join(':'))
    );
  } catch (err: any) {
    console.error('[CYBER_SENTINEL] Open referral-loop flags query failed:', err.message);
  }

  const seenPairs = new Set<string>();
  const batch = db.batch();
  let flaggedCount = 0;

  referredByMap.forEach((referrerUid, uid) => {
    if (referredByMap.get(referrerUid) !== uid) return;

    // A referred B, B referred A — direct loop. Dedupe so each pair is flagged once
    // (the map naturally visits both A→B and B→A).
    const pairKey = [uid, referrerUid].sort().join(':');
    if (seenPairs.has(pairKey) || alreadyFlaggedPairs.has(pairKey)) return;
    seenPairs.add(pairKey);

    const flagRef = db.collection('gembot_cyber_flags').doc();
    batch.set(flagRef, {
      uid,
      second_uid: referrerUid,
      check_type: 'REFERRAL_FRAUD_LOOP',
      detected_at: admin.firestore.FieldValue.serverTimestamp(),
      reviewed: false
    });
    flaggedCount++;
  });

  if (flaggedCount > 0) await batch.commit();
  return flaggedCount;
}
