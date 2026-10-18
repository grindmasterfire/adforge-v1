"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateSummitMultiplier = calculateSummitMultiplier;
exports.rollingCrewPower = rollingCrewPower;
// Canon multiplier (MULTIPLIER_JOURNAL_COPY.md): three independent deltas,
// summed, divided by 2.7143, plus 1.00, capped at the 1.2625x Sky Limit.
const SUMMIT_DIVISOR = 2.7143;
const SKY_LIMIT = 1.2625;
const STREAK_MAX_DELTA = 0.20;
const REF_MAX_DELTA = 0.25;
const CREW_MAX_DELTA = 0.2625;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const getStreakDelta = (days) => {
    if (days <= 2)
        return 0.00;
    if (days >= 6)
        return STREAK_MAX_DELTA;
    return (days - 2) * 0.05;
};
// Floored at 0 so retracted points (referralRetract.ts) can never drag the multiplier under 1.00
const getRefDelta = (networkPoints) => Math.max(0, Math.min(REF_MAX_DELTA, networkPoints / 40000));
// Base 0.05 fires on crew dock, scaling to 0.2625 at 16M rolling power
const getCrewDelta = (rollingPower) => Math.min(CREW_MAX_DELTA, 0.05 + (rollingPower / 16000000));
function calculateSummitMultiplier(days, refPoints, inCrew, crewPower) {
    const totalDelta = getStreakDelta(days) + getRefDelta(refPoints) + (inCrew ? getCrewDelta(crewPower) : 0);
    return Math.min(SKY_LIMIT, 1.00 + totalDelta / SUMMIT_DIVISOR);
}
/** Crew production over the last 30 days, from the crew's power_log entries. */
function rollingCrewPower(crewData, nowMs) {
    // Legacy crews with no log at all fall back to total_power; an empty log means
    // nothing banked in 30 days (a quiet crew is 0, not its lifetime total)
    if (!Array.isArray(crewData?.power_log))
        return Math.max(0, crewData?.total_power || 0);
    const powerLog = crewData.power_log;
    const sum = powerLog
        .filter(e => e.ts >= nowMs - THIRTY_DAYS_MS)
        .reduce((acc, e) => acc + (Number(e.power) || 0), 0);
    return Math.max(0, sum);
}
//# sourceMappingURL=summitMultiplier.js.map