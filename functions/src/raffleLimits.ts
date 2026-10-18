import { HttpsError } from 'firebase-functions/v2/https';

// Shared by seedRaffle, seedClanRaffle and seedCrewRaffle so every drum family
// follows one rule. Mirrored for display in components/Raffles/raffleLimits.ts.
export const TICKET_PRICE_MIN = 1;
export const TICKET_PRICE_MAX = 1000;
export const SEED_STAKE_MIN = 1;
export const SEED_STAKE_MAX = 1000;
// Royalty drums (smaller, ranked-only group) get a higher ceiling on both
export const ROYALTY_PRICE_MAX = 10000;
export const ROYALTY_STAKE_MAX = 10000;

/**
 * assertSeedLimits
 * Whole coins only. 1-1,000 for ticket price and opening stake, or 1-10,000
 * on a Royalty drum. A fractional price would floor to a 0-coin ticket in joinRaffle.
 */
export function assertSeedLimits(price: unknown, stake: unknown, royalty = false): void {
  const priceMax = royalty ? ROYALTY_PRICE_MAX : TICKET_PRICE_MAX;
  const stakeMax = royalty ? ROYALTY_STAKE_MAX : SEED_STAKE_MAX;
  if (typeof price !== 'number' || !Number.isInteger(price) || price < TICKET_PRICE_MIN || price > priceMax) {
    throw new HttpsError('invalid-argument', `Ticket price must be a whole number from ${TICKET_PRICE_MIN} to ${priceMax.toLocaleString()} coins.`);
  }
  if (typeof stake !== 'number' || !Number.isInteger(stake) || stake < SEED_STAKE_MIN || stake > stakeMax) {
    throw new HttpsError('invalid-argument', `Opening stake must be a whole number from ${SEED_STAKE_MIN} to ${stakeMax.toLocaleString()} coins.`);
  }
}
