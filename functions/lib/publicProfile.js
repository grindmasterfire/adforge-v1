"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mirrorPublicProfile = exports.PUBLIC_PROFILE_FIELDS = void 0;
exports.pickPublic = pickPublic;
const firestore_1 = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// The only profile fields other members may see: what rosters, registries and
// the referral tree render. Balances, escrow, payout, hotline, violations and
// classification stay in users/{uid}, which only its owner (and the server) reads.
exports.PUBLIC_PROFILE_FIELDS = [
    'alias', 'role', 'clan_role', 'crew_id', 'clan_id', 'crew_name', 'power',
    'sum_stakes', 'production_24h', 'isBooted', 'isMuted', 'isBannerman', 'isKnight',
    'summons_expiry', 'is_council', 'hill_score', 'weight', 'vanguard_rank',
    'stake_points', 'stake_day', 'created_at', 'referred_by', 'bounty_claimed'
];
function pickPublic(data) {
    const out = {};
    if (!data)
        return out;
    for (const k of exports.PUBLIC_PROFILE_FIELDS)
        if (data[k] !== undefined)
            out[k] = data[k];
    // The referrer's bounty bar needs cashout progress, not the cashout total itself:
    // capped at the 5,000 bounty line (payout.ts) so it reveals nothing past it
    out.bounty_progress = Math.min(5000, Math.max(0, Number(data.cashed_out_total) || 0));
    return out;
}
/**
 * mirrorPublicProfile — Firestore trigger on users/{uid}
 * Keeps public_profiles/{uid} equal to the allow-listed slice of the profile.
 * Skips the write when no public field changed, so wallet/escrow churn costs
 * nothing here.
 */
exports.mirrorPublicProfile = (0, firestore_1.onDocumentWritten)('users/{uid}', async (event) => {
    const ref = admin.firestore().collection('public_profiles').doc(event.params.uid);
    const after = event.data?.after;
    if (!after?.exists) {
        await ref.delete();
        return;
    }
    const next = pickPublic(after.data());
    const prev = pickPublic(event.data?.before?.data());
    // JSON compare is enough: Timestamps serialize to {_seconds,_nanoseconds}
    if (event.data?.before?.exists && JSON.stringify(prev) === JSON.stringify(next))
        return;
    await ref.set(next); // set, not merge: a field removed from the profile disappears here too
});
//# sourceMappingURL=publicProfile.js.map