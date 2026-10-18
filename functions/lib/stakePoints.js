"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.utcDay = exports.PUBLIC_STAKE_WEIGHT = exports.ALLIANCE_STAKE_WEIGHT = void 0;
exports.stakeFields = stakeFields;
const DAY_MS = 24 * 60 * 60 * 1000;
// Canon (Vanguard Algebra): private-hall stakes (clan drums, crew monthly
// drums) count 1 point per coin; the public hall counts half. Stake power lives one
// UTC day only — dailyVanguardCalculation ranks yesterday's stakes at 00:00.
exports.ALLIANCE_STAKE_WEIGHT = 1;
exports.PUBLIC_STAKE_WEIGHT = 0.5;
const utcDay = (ms) => Math.floor(ms / DAY_MS);
exports.utcDay = utcDay;
/**
 * stakeFields
 * Profile fields to write when `coins` are staked at `weight`. A stake from an
 * earlier day is dropped first, so the counter is always "today's stake".
 */
function stakeFields(userData, coins, weight, nowMs) {
    const today = (0, exports.utcDay)(nowMs);
    const carried = userData.stake_day === today ? Number(userData.stake_points) || 0 : 0;
    return { stake_points: carried + coins * weight, stake_day: today };
}
//# sourceMappingURL=stakePoints.js.map