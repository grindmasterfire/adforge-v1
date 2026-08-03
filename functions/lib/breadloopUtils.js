"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWindowId = exports.DEV_POT_PER_SEAT = void 0;
/**
 * DEV_POT_PER_SEAT
 * Canon: QA stand-in for real AppLovin MAX CPM revenue per
 * confirmed seat. When S2S callbacks are wired in a future
 * sprint this constant is removed and pot_coins grows from
 * real revenue callbacks instead.
 */
exports.DEV_POT_PER_SEAT = 100;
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