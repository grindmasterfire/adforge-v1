"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gembotCyberSentinel = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const cyberCheckEarnRate_1 = require("./cyberCheckEarnRate");
const cyberCheckReferralFraud_1 = require("./cyberCheckReferralFraud");
const cyberCheckCoordinatedFlags_1 = require("./cyberCheckCoordinatedFlags");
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
exports.gembotCyberSentinel = (0, scheduler_1.onSchedule)({
    schedule: '0 * * * *',
    timeoutSeconds: 300,
    memory: '512MiB',
}, async () => {
    const db = admin.firestore();
    // Three fully independent checks — no shared data dependency — run concurrently
    // rather than serially to stay well clear of the 300s timeout.
    const [earnRateFlags, referralFlags, coordinatedFlags] = await Promise.all([
        (0, cyberCheckEarnRate_1.checkEarnRateAnomaly)(db),
        (0, cyberCheckReferralFraud_1.checkReferralFraudLoop)(db),
        (0, cyberCheckCoordinatedFlags_1.checkCoordinatedFlagAttack)(db)
    ]);
    const anomaliesFound = earnRateFlags + referralFlags + coordinatedFlags;
    console.log(JSON.stringify({
        run_at: Date.now(),
        checks_completed: 3,
        anomalies_found: anomaliesFound,
        sentinel_version: 'V1'
    }));
});
//# sourceMappingURL=gembotCyberSentinel.js.map