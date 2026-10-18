const DAY_MS = 24 * 60 * 60 * 1000;
export const STREAK_RESET_MS = 2 * DAY_MS; // 48h without a Breadloop session breaks the streak

/**
 * nextStreak
 * Canon ritual: one completed Breadloop session per day keeps the streak.
 * Same UTC day → unchanged (null = nothing to write); within 48h → +1;
 * longer gap or first ever → 1.
 */
export function nextStreak(data: FirebaseFirestore.DocumentData, nowMs: number): number | null {
  const lastMs = data.last_ritual?.toMillis ? data.last_ritual.toMillis() : 0;
  if (lastMs && Math.floor(lastMs / DAY_MS) === Math.floor(nowMs / DAY_MS)) return null;
  return lastMs && nowMs - lastMs <= STREAK_RESET_MS ? (data.streak || 0) + 1 : 1;
}

/** The streak the multiplier may use: a Ghost (48h+ since last session) counts as 0. */
export function liveStreak(data: FirebaseFirestore.DocumentData, nowMs: number): number {
  const lastMs = data.last_ritual?.toMillis ? data.last_ritual.toMillis() : 0;
  return lastMs && nowMs - lastMs <= STREAK_RESET_MS ? (data.streak || 0) : 0;
}
