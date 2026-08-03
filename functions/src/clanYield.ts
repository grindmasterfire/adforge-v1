import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';

// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * dailyClanYieldCalculation - The Settlement & Aggregation sentinel for Clans.
 * Calculates total historical clan raffle jackpot yields and active drum counts,
 * writing them directly to the Clan document.
 * This runs at 00:00 UTC daily to prevent expensive recurring live-queries by clients,
 * adhering strictly to the Cost Incurred and Universal Suffrage performance guidelines.
 */
export const dailyClanYieldCalculation = onSchedule({
  schedule: '0 0 * * *',
  timeZone: 'UTC',
}, async () => {
  const db = admin.firestore();
  
  try {
    // 1. Fetch all ACTIVE Clans
    const clansSnap = await db.collection('clans')
      .where('status', '==', 'ACTIVE')
      .get();
      
    if (clansSnap.empty) {
      console.log('[ CLAN_YIELD_CALCULATION_COMPLETE | NO ACTIVE CLANS DETECTED ]');
      return;
    }

    const updates: { ref: admin.firestore.DocumentReference; data: { jackpot_yield: number; active_drums: number } }[] = [];

    // 2. Query and aggregate history/drums for each active Clan
    for (const clanDoc of clansSnap.docs) {
      const clanId = clanDoc.id;

      // Query historical yield
      const historySnap = await db.collection('clan_raffle_history')
        .where('clan_id', '==', clanId)
        .get();

      let totalYield = 0;
      historySnap.forEach(doc => {
        const data = doc.data();
        const jackpot = typeof data.jackpot === 'number' ? data.jackpot : 0;
        totalYield += jackpot;
      });

      // Query active drums
      const activeDrumsSnap = await db.collection('clan_raffles')
        .where('clan_id', '==', clanId)
        .where('status', '==', 'ACTIVE')
        .get();

      const activeDrumsCount = activeDrumsSnap.size;

      updates.push({
        ref: clanDoc.ref,
        data: {
          jackpot_yield: totalYield,
          active_drums: activeDrumsCount,
        }
      });
    }

    // 3. Commit batch writes using a chunked pattern of 400 for safety
    let batch = db.batch();
    let counter = 0;

    for (const update of updates) {
      batch.update(update.ref, update.data);
      counter++;

      if (counter >= 400) {
        await batch.commit();
        batch = db.batch();
        counter = 0;
      }
    }

    if (counter > 0) {
      await batch.commit();
    }

    console.log(`[ CLAN_YIELD_CALCULATION_COMPLETE | UPDATED ${updates.length} CLANS ]`);
  } catch (error) {
    console.error('[ CLAN_YIELD_CALCULATION_FAILURE ]', error);
  }
});
