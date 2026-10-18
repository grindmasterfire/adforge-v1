/**
 * AdForge Physics Engine V1- THE CONSTITUTION
 * The Law: 1000 Coins = $1.00 USD.
 * Protocol: Summit Multiplier Delta Algorithm & Cleave Laws.
 */

// CORE CONVERSION
export const COIN_VAL = 1000;
export const PAYOUT_MIN = 5000;

// THE CANONICAL ROLE WEIGHTS MAP
export const ROLE_WEIGHTS: Record<string, number> = {
  Founder: 100,
  Sergeant: 90,
  Admin: 80,
  Mod: 70,
  Knight: 60,
  Bannerman: 50,
  Acolyte: 10
};

export const getRoleWeight = (role: string): number => {
  return ROLE_WEIGHTS[role] || 10;
};

// THE SUMMIT ARCHITECTURE
export const SUMMIT_DIVISOR = 2.7143;
export const SKY_LIMIT = 1.2625;

// THE CLEAVE LAWS
export const PRODUCTION_CLEAVE = {
  RESERVE: 0.15,
  USER: 0.85
};

export const RAFFLE_CLEAVE = {
  JACKPOT: 0.75,
  VAULT: 0.15,
  HOUSE: 0.10
};

// STRIKE 17: DELTA THRESHOLDS
export const STREAK_MAX_DELTA = 0.20;
export const REF_MAX_DELTA = 0.25;
export const CREW_MAX_DELTA = 0.2625;

/**
 * getStreakDelta: 6-Day Graduation Curve
 * Protocol: (Days - 2) * 0.05 | Cap: 0.20
 */
export const getStreakDelta = (days: number): number => {
  if (days <= 2) return 0.00;
  if (days >= 6) return STREAK_MAX_DELTA;
  return (days - 2) * 0.05;
};

export const getRefDelta = (networkPoints: number): number => {
  // Floor at 0 — corrupt negative referral_points must never depress multiplier below 1.00
  return Math.max(0, Math.min(REF_MAX_DELTA, networkPoints / 40000));
};

export const getCrewDelta = (rollingPower: number, inCrew = false): number => {
  // Canon: the 0.05 base fires the moment a member docks, even before the crew
  // has rolling production (matches functions/src/summitMultiplier.ts).
  // Undocked callers that pass no flag keep the legacy power-only behavior.
  if (!inCrew && rollingPower <= 0) return 0.00;
  // Floor at 0 — negative crew power must never depress the multiplier
  return Math.max(0, Math.min(CREW_MAX_DELTA, 0.05 + (rollingPower / 16000000)));
};

export const calculateSummitMultiplier = (
  days: number,
  refPoints: number,
  crewPower: number,
  inCrew = false
): number => {
  const ds = getStreakDelta(days);
  const dr = getRefDelta(refPoints);
  const dc = getCrewDelta(crewPower, inCrew);
  const totalDelta = ds + dr + dc;
  const bonus = totalDelta / SUMMIT_DIVISOR;
  // Round to 4 decimal places to eliminate IEEE 754 float drift at the SKY_LIMIT clamp
  return Math.min(SKY_LIMIT, Math.round((1.00 + bonus) * 10000) / 10000);
};

/**
 * calculateMaxBuff: Identity Bridge
 */
export const calculateMaxBuff = (days: number, refPoints: number, crewPower: number, inCrew = false): number => {
  return calculateSummitMultiplier(days, refPoints, crewPower, inCrew);
};

/**
 * toUSD: Currency Translation
 */
export const toUSD = (coins: number): string => {
  return (coins / COIN_VAL).toFixed(2);
};

/**
 * applyArrears: Clinical Multiplier Application
 * Must use Math.floor to maintain ledger integrity.
 */
export const applyArrears = (base: number, mult: number): number => {
  return Math.floor(base * mult);
};

/**
 * generateForensicProof: Triple Hash Law Solder
 */
export const generateForensicProof = (drumHash: string, ticketHash: string): string => {
  return `${drumHash} : ${ticketHash}`.toUpperCase();
};
/**
 * liveStreak: the streak the server will actually pay on. A Ghost (48h+ since
 * the last passed Breadloop session) earns 0 even though the stored streak
 * only resets at their next session (functions/src/streak.ts).
 */
export const liveStreak = (streak: number, lastRitual: any, nowMs = Date.now()): number => {
  const lastMs = lastRitual?.toMillis ? lastRitual.toMillis() : 0;
  return lastMs && nowMs - lastMs <= 48 * 60 * 60 * 1000 ? (streak || 0) : 0;
};
