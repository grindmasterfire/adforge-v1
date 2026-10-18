/**
 * Raffle seeding limits — every drum (public, clan, crew) uses 1-1,000; Royalty
 * drums get a 10,000 ceiling.
 * Mirrors functions/src/raffleLimits.ts, which the server actually enforces.
 * 1-coin floors let members spend leftover "dust" coins.
 */
export const TICKET_PRICE_MIN = 1;
export const TICKET_PRICE_MAX = 1000;
export const SEED_STAKE_MIN = 1;
export const SEED_STAKE_MAX = 1000;
export const ROYALTY_PRICE_MAX = 10000;
export const ROYALTY_STAKE_MAX = 10000;
