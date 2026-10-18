import { HttpsError } from 'firebase-functions/v2/https';

// Shared by seedRaffle (public) and seedClanRaffle (clan walled garden) so both
// drum families follow one rule. Mirrored for display in components/Raffles/raffleLimits.ts.
export const TICKET_PRICE_MIN = 1;
export const TICKET_PRICE_MAX = 1000;
export const SEED_STAKE_MIN = 1;
export const SEED_STAKE_MAX = 1000;

/**
 * assertSeedLimits
 * Whole coins only, 1-1,000 for both ticket price and opening stake. A
 * fractional price would floor to a 0-coin ticket in joinRaffle.
 */
export function assertSeedLimits(price: unknown, stake: unknown): void {
  if (typeof price !== 'number' || !Number.isInteger(price) || price < TICKET_PRICE_MIN || price > TICKET_PRICE_MAX) {
    throw new HttpsError('invalid-argument', `Ticket price must be a whole number from ${TICKET_PRICE_MIN} to ${TICKET_PRICE_MAX.toLocaleString()} coins.`);
  }
  if (typeof stake !== 'number' || !Number.isInteger(stake) || stake < SEED_STAKE_MIN || stake > SEED_STAKE_MAX) {
    throw new HttpsError('invalid-argument', `Opening stake must be a whole number from ${SEED_STAKE_MIN} to ${SEED_STAKE_MAX.toLocaleString()} coins.`);
  }
}
