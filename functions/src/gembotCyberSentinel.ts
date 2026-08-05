import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import { checkEarnRateAnomaly } from './cyberCheckEarnRate';
import { checkReferralFraudLoop } from './cyberCheckReferralFraud';
import { checkCoordinatedFlagAttack } from './cyberCheckCoordinatedFlags';

// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
  admin.initializeApp();
}

/**
 * gembotCyberSentinel
 * Purpose: Hourly behavioral-anomaly sweep. Three independent, keyword/threshold-based
 * checks (no model calls) — earn rate anomaly, direct referral loop, coordinated flag
 * brigading. Each writes its own findings to gembot_cyber_flags for operator review.
 */
export const gembotCyberSentinel = onSchedule({
  schedule: '0 * * * *',
  timeoutSeconds: 300,
  memory: '512MiB',
}, async () => {
  const db = admin.firestore();

  // Three fully independent checks — no shared data dependency — run concurrently
  // rather than serially to stay well clear of the 300s timeout.
  const [earnRateFlags, referralFlags, coordinatedFlags] = await Promise.all([
    checkEarnRateAnomaly(db),
    checkReferralFraudLoop(db),
    checkCoordinatedFlagAttack(db)
  ]);

  const anomaliesFound = earnRateFlags + referralFlags + coordinatedFlags;

  console.log(JSON.stringify({
    run_at: Date.now(),
    checks_completed: 3,
    anomalies_found: anomaliesFound,
    sentinel_version: 'V1'
  }));
});
