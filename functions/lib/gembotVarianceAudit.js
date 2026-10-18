"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gembotVarianceAudit = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const RUNNING_STALE_MS = 30 * 60 * 1000;
const SAMPLE_SIZE = 100;
const TICKET_TIMING_SAMPLE = 50;
const WIN_RATE_FLAG_THRESHOLD = 0.15; // 15+ wins out of 100
const TIMING_STDDEV_THRESHOLD_SEC = 5;
const LAST_MINUTE_MS = 60 * 1000;
const TIMING_EXPLOIT_MIN_OCCURRENCES = 3;
function stddev(values) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
    return Math.sqrt(variance);
}
/**
 * gembotVarianceAudit
 * Purpose: Weekly statistical fairness audit over settled raffle history. Findings are
 * advisory — flags for manual review, no automatic enforcement action taken here.
 */
exports.gembotVarianceAudit = (0, scheduler_1.onSchedule)({
    schedule: '30 0 * * 0',
    timeZone: 'UTC',
    timeoutSeconds: 540,
    memory: '1GiB',
}, async () => {
    const db = admin.firestore();
    const lockRef = db.collection('audits_meta').doc('variance_audit');
    const lockSnap = await lockRef.get();
    if (lockSnap.exists) {
        const lockData = lockSnap.data() || {};
        const startedAtMs = typeof lockData.started_at?.toMillis === 'function' ? lockData.started_at.toMillis() : 0;
        if (lockData.status === 'RUNNING' && Date.now() - startedAtMs < RUNNING_STALE_MS) {
            console.log('[VARIANCE_AUDIT] Previous run still in progress. Skipping.');
            return;
        }
    }
    await lockRef.set({ status: 'RUNNING', started_at: admin.firestore.FieldValue.serverTimestamp() });
    // Settled raffle history: status CLOSED is the actual value raffleClose.ts writes
    // (not 'SETTLED' — that status never existed). SETTLED_UNCLAIMED (Task 3D) is a real
    // draw too, just with the jackpot absorbed to vault, so it counts toward the sample.
    let raffleSnap;
    try {
        raffleSnap = await db.collection('raffles')
            .where('status', 'in', ['CLOSED', 'SETTLED_UNCLAIMED'])
            .orderBy('closed_at', 'desc')
            .limit(SAMPLE_SIZE)
            .get();
    }
    catch (err) {
        console.error('[VARIANCE_AUDIT] Raffle history query failed:', err.message);
        await lockRef.set({
            status: 'COMPLETE',
            completed_at: admin.firestore.FieldValue.serverTimestamp(),
            findings: { error: err.message }
        });
        return;
    }
    const raffles = raffleSnap.docs.map(d => ({ id: d.id, ref: d.ref, ...d.data() }));
    // CHECK A — winner distribution fairness
    // Winners live in server-only draw_winners (drum docs carry hashes only);
    // legacy drums closed before that still have winner_uid on the doc
    const winnerDocs = raffles.length
        ? await db.getAll(...raffles.map(r => db.collection('draw_winners').doc(`raffles_${r.id}`)))
        : [];
    const winCounts = new Map();
    raffles.forEach((r, i) => {
        const w = winnerDocs[i]?.data()?.uid || r.winner_uid;
        if (w)
            winCounts.set(w, (winCounts.get(w) || 0) + 1);
    });
    const overrepresentedWinners = Array.from(winCounts.entries())
        .filter(([, count]) => raffles.length > 0 && count >= raffles.length * WIN_RATE_FLAG_THRESHOLD)
        .map(([uid, count]) => ({ uid, wins: count }));
    // CHECK B — timing pattern analysis. closed_at is a plain epoch-ms number (Date.now()),
    // not a Firestore Timestamp — no .seconds property, hence the /1000. Low stddev on
    // seconds-within-minute indicates winner selection is not uniformly distributed across
    // time. Could indicate PRNG seed correlation. Requires manual review.
    const secondsWithinMinute = raffles
        .filter(r => typeof r.closed_at === 'number')
        .map(r => Math.floor(r.closed_at / 1000) % 60);
    const timingStddev = secondsWithinMinute.length > 1 ? stddev(secondsWithinMinute) : null;
    const suspiciousTiming = timingStddev !== null && timingStddev < TIMING_STDDEV_THRESHOLD_SEC;
    // CHECK C — ticket purchase timing analysis (last-second buying exploit pattern)
    const ticketTimingSample = raffles.slice(0, TICKET_TIMING_SAMPLE);
    const lastSecondBuyCounts = new Map();
    for (const r of ticketTimingSample) {
        if (typeof r.closed_at !== 'number')
            continue;
        let ticketsSnap;
        try {
            ticketsSnap = await r.ref.collection('tickets').get();
        }
        catch {
            continue;
        }
        ticketsSnap.docs.forEach(t => {
            const purchasedAt = t.data().purchased_at;
            const uid = t.data().uid;
            const gap = r.closed_at - purchasedAt;
            if (typeof purchasedAt === 'number' && uid && gap >= 0 && gap <= LAST_MINUTE_MS) {
                lastSecondBuyCounts.set(uid, (lastSecondBuyCounts.get(uid) || 0) + 1);
            }
        });
    }
    const timingExploitUids = Array.from(lastSecondBuyCounts.entries())
        .filter(([, count]) => count >= TIMING_EXPLOIT_MIN_OCCURRENCES)
        .map(([uid, count]) => ({ uid, occurrences: count }));
    if (timingExploitUids.length > 0) {
        const batch = db.batch();
        timingExploitUids.forEach(({ uid, occurrences }) => {
            const flagRef = db.collection('gembot_cyber_flags').doc();
            batch.set(flagRef, {
                uid,
                check_type: 'TIMING_EXPLOIT_PATTERN',
                detected_at: admin.firestore.FieldValue.serverTimestamp(),
                occurrences,
                reviewed: false
            });
        });
        await batch.commit();
    }
    const findings = {
        sample_size: raffles.length,
        overrepresented_winners: overrepresentedWinners,
        timing_stddev_seconds: timingStddev,
        suspicious_timing_pattern: suspiciousTiming,
        timing_exploit_uids: timingExploitUids
    };
    await lockRef.set({
        status: 'COMPLETE',
        completed_at: admin.firestore.FieldValue.serverTimestamp(),
        findings
    });
    console.log(JSON.stringify({
        run_at: Date.now(),
        checks_completed: 3,
        anomalies_found: overrepresentedWinners.length + (suspiciousTiming ? 1 : 0) + timingExploitUids.length,
        sentinel_version: 'V1'
    }));
});
//# sourceMappingURL=gembotVarianceAudit.js.map