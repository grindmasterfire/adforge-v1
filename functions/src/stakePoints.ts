const DAY_MS = 24 * 60 * 60 * 1000;

// Canon (Vanguard Algebra): private-hall stakes (clan drums, crew monthly
// drums) count 1 point per coin; the public hall counts half. Stake power lives one
// UTC day only — dailyVanguardCalculation ranks yesterday's stakes at 00:00.
export const ALLIANCE_STAKE_WEIGHT = 1;
export const PUBLIC_STAKE_WEIGHT = 0.5;

export const utcDay = (ms: number): number => Math.floor(ms / DAY_MS);

/**
 * stakeFields
 * Profile fields to write when `coins` are staked at `weight`. A stake from an
 * earlier day is dropped first, so the counter is always "today's stake".
 */
export function stakeFields(userData: FirebaseFirestore.DocumentData, coins: number, weight: number, nowMs: number) {
  const today = utcDay(nowMs);
  const carried = userData.stake_day === today ? Number(userData.stake_points) || 0 : 0;
  return { stake_points: carried + coins * weight, stake_day: today };
}
