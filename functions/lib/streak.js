"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STREAK_RESET_MS = void 0;
exports.nextStreak = nextStreak;
exports.liveStreak = liveStreak;
const DAY_MS = 24 * 60 * 60 * 1000;
exports.STREAK_RESET_MS = 2 * DAY_MS; // 48h without a Breadloop session breaks the streak
/**
 * nextStreak
 * Canon ritual: one completed Breadloop session per day keeps the streak.
 * Same UTC day → unchanged (null = nothing to write); within 48h → +1;
 * longer gap or first ever → 1.
 */
function nextStreak(data, nowMs) {
    const lastMs = data.last_ritual?.toMillis ? data.last_ritual.toMillis() : 0;
    if (lastMs && Math.floor(lastMs / DAY_MS) === Math.floor(nowMs / DAY_MS))
        return null;
    return lastMs && nowMs - lastMs <= exports.STREAK_RESET_MS ? (data.streak || 0) + 1 : 1;
}
/** The streak the multiplier may use: a Ghost (48h+ since last session) counts as 0. */
function liveStreak(data, nowMs) {
    const lastMs = data.last_ritual?.toMillis ? data.last_ritual.toMillis() : 0;
    return lastMs && nowMs - lastMs <= exports.STREAK_RESET_MS ? (data.streak || 0) : 0;
}
//# sourceMappingURL=streak.js.map