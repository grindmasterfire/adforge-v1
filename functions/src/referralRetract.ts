import { onDocumentDeleted } from 'firebase-functions/v2/firestore';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

// Same tier table registerReferral credits with (referral.ts)
const TIER_POINTS = [10, 5, 3, 2];

/**
 * retractReferralPoints — Firestore trigger on users/{uid} delete
 * Canon: Network Power lasts only while the referred account exists. When a
 * profile is deleted, take back the points it gave each of up to 4 ancestors
 * (and the direct referrer's referral_count). Its payout_destinations claim is
 * deliberately kept, so a deleted-and-recreated account can't reuse a payout
 * account to farm another bounty.
 */
export const retractReferralPoints = onDocumentDeleted('users/{uid}', async (event) => {
  const deleted = event.data?.data();
  if (!deleted?.referred_by) return;
  const db = admin.firestore();
  const uid = event.params.uid;

  let ancestorUid: string | undefined = deleted.referred_by;
  for (let tier = 0; tier < TIER_POINTS.length && ancestorUid && ancestorUid !== uid; tier++) {
    const ref = db.collection('users').doc(ancestorUid);
    const snap = await ref.get();
    if (!snap.exists) break;
    const data = snap.data() || {};
    // Never drive the counters negative (e.g. points granted before this trigger existed were already adjusted)
    const points = Math.min(TIER_POINTS[tier], Math.max(0, Number(data.referral_points) || 0));
    await ref.update({
      referral_points: FieldValue.increment(-points),
      ...(tier === 0 && (data.referral_count || 0) > 0 ? { referral_count: FieldValue.increment(-1) } : {}),
      ...(tier > 0 && (data[`network_t${tier + 1}_count`] || 0) > 0 ? { [`network_t${tier + 1}_count`]: FieldValue.increment(-1) } : {})
    });
    ancestorUid = data.referred_by;
  }
});
