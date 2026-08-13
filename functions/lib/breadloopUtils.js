"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWindowId = void 0;
exports.getPotPerSeat = getPotPerSeat;
/**
 * getPotPerSeat
 * Bootstrap placeholder — set config/platform.pot_per_seat to real CPM value when
 * AppLovin MAX S2S callbacks are wired. No code deploy needed, just update Firestore.
 */
async function getPotPerSeat(db) {
    const snap = await db.collection('config').doc('platform').get();
    const val = snap.data()?.pot_per_seat;
    return typeof val === 'number' ? val : 100;
}
/**
 * getWindowId
 * Purpose: Derives the canonical window document ID from any
 * timestamp by flooring to the nearest 10-minute boundary.
 * Format: YYYY-MM-DD-HH-MM (UTC)
 * Canon Reference: Breadloop V2 — global 10-minute window clock.
 */
const getWindowId = (now) => {
    const y = now.getUTCFullYear();
    const mo = String(now.getUTCMonth() + 1).padStart(2, '0');
    const d = String(now.getUTCDate()).padStart(2, '0');
    const h = String(now.getUTCHours()).padStart(2, '0');
    const m = String(Math.floor(now.getUTCMinutes() / 10) * 10)
        .padStart(2, '0');
    return `${y}-${mo}-${d}-${h}-${m}`;
};
exports.getWindowId = getWindowId;
//# sourceMappingURL=breadloopUtils.js.map