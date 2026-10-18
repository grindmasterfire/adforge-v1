/**
 * Raffle seeding limits — every drum type (public, clan) uses the same bounds.
 * Mirrors functions/src/raffleLimits.ts, which the server actually enforces.
 * 1-coin floors let members spend leftover "dust" coins.
 */
export const TICKET_PRICE_MIN = 1;
export const TICKET_PRICE_MAX = 1000;
export const SEED_STAKE_MIN = 1;
export const SEED_STAKE_MAX = 1000;
