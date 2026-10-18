import { describe, it, expect } from 'vitest';
import {
  getStreakDelta,
  getRefDelta,
  getCrewDelta,
  calculateSummitMultiplier,
  liveStreak,
  toUSD,
  applyArrears,
  generateForensicProof,
  COIN_VAL,
  SKY_LIMIT,
  STREAK_MAX_DELTA,
  REF_MAX_DELTA,
  CREW_MAX_DELTA,
  PAYOUT_MIN,
} from '../physics';

describe('AdForge Physics — getStreakDelta', () => {
  it('returns 0 for day 0 (never logged in)', () => expect(getStreakDelta(0)).toBe(0));
  it('returns 0 for day 1', () => expect(getStreakDelta(1)).toBe(0));
  it('returns 0 for day 2 (gate threshold)', () => expect(getStreakDelta(2)).toBe(0));

  it('returns 0.05 for day 3', () => expect(getStreakDelta(3)).toBeCloseTo(0.05));
  it('returns 0.10 for day 4', () => expect(getStreakDelta(4)).toBeCloseTo(0.10));
  it('returns 0.15 for day 5', () => expect(getStreakDelta(5)).toBeCloseTo(0.15));

  it('caps at STREAK_MAX_DELTA (0.20) for day 6', () => {
    expect(getStreakDelta(6)).toBe(STREAK_MAX_DELTA);
    expect(STREAK_MAX_DELTA).toBe(0.20);
  });
  it('never exceeds cap for absurd day count', () => {
    expect(getStreakDelta(365)).toBe(STREAK_MAX_DELTA);
  });
});

describe('AdForge Physics — getRefDelta', () => {
  it('returns 0 for 0 network points', () => expect(getRefDelta(0)).toBe(0));

  it('scales linearly: 4000 pts → 0.10', () => {
    // 4000 / 40000 = 0.10, below REF_MAX_DELTA (0.25)
    expect(getRefDelta(4000)).toBeCloseTo(0.10);
  });

  it('hits cap at exactly 10000 points', () => {
    // 10000 / 40000 = 0.25 === REF_MAX_DELTA
    expect(getRefDelta(10000)).toBeCloseTo(REF_MAX_DELTA);
    expect(REF_MAX_DELTA).toBe(0.25);
  });

  it('clamps to REF_MAX_DELTA beyond 10000 points', () => {
    expect(getRefDelta(40000)).toBe(REF_MAX_DELTA);
    expect(getRefDelta(999999)).toBe(REF_MAX_DELTA);
  });
});

describe('AdForge Physics — getCrewDelta', () => {
  it('returns 0 when undocked (rollingPower = 0)', () => {
    expect(getCrewDelta(0)).toBe(0);
  });

  it('returns base 0.05 + tiny bonus for minimal power', () => {
    // 0.05 + (1 / 16000000) ≈ 0.05 — just above base
    const delta = getCrewDelta(1);
    expect(delta).toBeGreaterThan(0.05);
    expect(delta).toBeLessThan(0.06);
  });

  it('caps at CREW_MAX_DELTA (0.2625) for massive power', () => {
    expect(getCrewDelta(999999999)).toBe(CREW_MAX_DELTA);
    expect(CREW_MAX_DELTA).toBe(0.2625);
  });

  it('scales between base and cap for moderate power', () => {
    const low = getCrewDelta(1000);
    const high = getCrewDelta(1000000);
    expect(high).toBeGreaterThan(low);
  });
});

describe('AdForge Physics — calculateSummitMultiplier', () => {
  it('returns exactly 1.00 for cold-start acolyte (day 1, no refs, no crew)', () => {
    // All deltas = 0 → bonus = 0 → 1.00 + 0 = 1.00
    expect(calculateSummitMultiplier(1, 0, 0)).toBe(1.00);
  });

  it('returns exactly 1.00 for day 2 (below streak gate)', () => {
    expect(calculateSummitMultiplier(2, 0, 0)).toBe(1.00);
  });

  it('is above 1.00 for day 3 streak', () => {
    expect(calculateSummitMultiplier(3, 0, 0)).toBeGreaterThan(1.00);
  });

  it('never exceeds SKY_LIMIT (1.2625) even at max inputs', () => {
    const result = calculateSummitMultiplier(999, 999999, 999999999);
    // Max deltas: 0.20 + 0.25 + 0.2625 = 0.7125 / 2.7143 = 0.26249...
    // Theoretical max is just under SKY_LIMIT due to SUMMIT_DIVISOR — ceiling is unreachable
    expect(result).toBeLessThanOrEqual(SKY_LIMIT);
    expect(result).toBeGreaterThan(1.26);
    expect(SKY_LIMIT).toBe(1.2625);
  });

  it('increases proportionally with more deltas', () => {
    const base = calculateSummitMultiplier(2, 0, 0);      // 1.00
    const withStreak = calculateSummitMultiplier(6, 0, 0); // streak only
    const withAll = calculateSummitMultiplier(6, 10000, 1600000); // all three
    expect(withStreak).toBeGreaterThan(base);
    expect(withAll).toBeGreaterThan(withStreak);
  });
});

describe('AdForge Physics — toUSD', () => {
  it('converts COIN_VAL (1000) to "$1.00"', () => {
    expect(toUSD(COIN_VAL)).toBe('1.00');
    expect(COIN_VAL).toBe(1000);
  });

  it('converts PAYOUT_MIN (5000) to "$5.00"', () => {
    expect(toUSD(PAYOUT_MIN)).toBe('5.00');
    expect(PAYOUT_MIN).toBe(5000);
  });

  it('returns two decimal places on fractional result', () => {
    expect(toUSD(1500)).toBe('1.50');
    expect(toUSD(100)).toBe('0.10');
  });

  it('handles zero correctly', () => {
    expect(toUSD(0)).toBe('0.00');
  });
});

describe('AdForge Physics — applyArrears', () => {
  it('applies 1.00x multiplier cleanly', () => {
    expect(applyArrears(1000, 1.00)).toBe(1000);
  });

  it('floors the result (maintains ledger integrity)', () => {
    // 1001 * 1.2625 = 1263.7625 → floor = 1263
    expect(applyArrears(1001, 1.2625)).toBe(1263);
  });

  it('floors fractional multiplier output', () => {
    // 7 * 1.5 = 10.5 → floor = 10
    expect(applyArrears(7, 1.5)).toBe(10);
  });

  it('applies sky limit multiplier to typical payout', () => {
    // 5000 * 1.2625 = 6312.5 → floor = 6312
    expect(applyArrears(PAYOUT_MIN, SKY_LIMIT)).toBe(6312);
  });
});

describe('AdForge Physics — generateForensicProof', () => {
  it('produces DRUM : TICKET format uppercased', () => {
    expect(generateForensicProof('abc123', 'xyz789')).toBe('ABC123 : XYZ789');
  });

  it('uppercases all characters', () => {
    expect(generateForensicProof('drum', 'ticket')).toBe('DRUM : TICKET');
  });

  it('preserves already-uppercase inputs', () => {
    expect(generateForensicProof('HASHONE', 'HASHTWO')).toBe('HASHONE : HASHTWO');
  });

  it('includes the colon-space separator exactly', () => {
    const proof = generateForensicProof('A', 'B');
    expect(proof).toContain(' : ');
  });
});

describe('AdForge Physics — display matches server banking', () => {
  it('docked member with no rolling power still gets the 0.05 crew base', () =>
    expect(getCrewDelta(0, true)).toBeCloseTo(0.05));
  it('undocked member gets no crew delta', () => expect(getCrewDelta(0, false)).toBe(0));
  it('Ghost (48h+ since last session) shows streak 0', () =>
    expect(liveStreak(6, { toMillis: () => Date.now() - 49 * 3600e3 })).toBe(0));
  it('active streak is kept', () =>
    expect(liveStreak(6, { toMillis: () => Date.now() - 3600e3 })).toBe(6));
});
