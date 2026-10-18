import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import { severClan, CLAN_QUORUM, INTEGRITY_GRACE_MS } from './clanSever';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * clanIntegritySweep — hourly
 * Charter (Severance Fail-Safe): a clan whose INTEGRITY_WARNING has run its
 * full 168 hours without a 4th crew docking is severed. The clock cannot be
 * paused; docking a 4th crew (voteOnClanApplication) is the only thing that
 * clears it.
 */
export const clanIntegritySweep = onSchedule('every 60 minutes', async () => {
  const db = admin.firestore();
  const expired = await db.collection('clans')
    .where('integrity_warning_at', '<=', Date.now() - INTEGRITY_GRACE_MS)
    .get();
  for (const doc of expired.docs) {
    const clan = doc.data();
    if (clan.status !== 'ACTIVE' || (clan.activeCrews || 0) >= CLAN_QUORUM) continue;
    await severClan(db, doc.id, 'SEVERED');
    console.log(`[ CLAN_SEVERED | ${doc.id} | 168H INTEGRITY WINDOW EXPIRED ]`);
  }
});
