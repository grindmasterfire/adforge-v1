"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gembotBClassReverify = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const FETCH_TIMEOUT_MS = 10000;
const STRIKES_TO_RETIRE = 2; // one bad week can be an outage; two in a row is a dead tunnel
// Reachable = the site answers with anything but a 4xx/5xx (redirects are followed).
async function reachable(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
        const res = await fetch(url, { method: 'GET', redirect: 'follow', signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Gembot-LinkCheck)' } });
        // 403/429 usually means bot protection on a live site, not a dead one
        return res.ok || res.status === 403 || res.status === 429;
    }
    catch {
        return false;
    }
    finally {
        clearTimeout(timer);
    }
}
/**
 * gembotBClassReverify — weekly, Wednesday 00:00 UTC (mid-week, apart from Sunday discovery)
 * Discovery only ever adds listings. This re-checks every listed outpost so a
 * shut-down site doesn't stay on the "verified link" directory forever. Two
 * failed checks in a row set status RETIRED (hidden by BClassOutpost.tsx); the
 * doc is kept so discovery's name/domain dedup never re-adds it.
 */
exports.gembotBClassReverify = (0, scheduler_1.onSchedule)({ schedule: '0 0 * * 3', timeZone: 'UTC' }, async () => {
    const db = admin.firestore();
    const snap = await db.collection('b_class_outposts').get();
    let retired = 0, healthy = 0;
    for (const doc of snap.docs) {
        const d = doc.data();
        if (d.status === 'RETIRED')
            continue;
        const link = String(d.link || '');
        const ok = link.startsWith('https://') && await reachable(link);
        if (ok) {
            healthy++;
            await doc.ref.update({ status: 'ACTIVE', link_strikes: 0, rechecked_at: firestore_1.FieldValue.serverTimestamp() });
            continue;
        }
        const strikes = (Number(d.link_strikes) || 0) + 1;
        if (strikes >= STRIKES_TO_RETIRE)
            retired++;
        await doc.ref.update({
            link_strikes: strikes,
            status: strikes >= STRIKES_TO_RETIRE ? 'RETIRED' : (d.status || 'ACTIVE'),
            rechecked_at: firestore_1.FieldValue.serverTimestamp()
        });
    }
    console.log(`[ GEMBOT_BCLASS_REVERIFY ] healthy ${healthy} | retired ${retired} | checked ${snap.size}`);
});
//# sourceMappingURL=bclassReverify.js.map