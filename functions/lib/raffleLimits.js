"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SEED_STAKE_MAX = exports.SEED_STAKE_MIN = exports.TICKET_PRICE_MAX = exports.TICKET_PRICE_MIN = void 0;
exports.assertSeedLimits = assertSeedLimits;
const https_1 = require("firebase-functions/v2/https");
// Shared by seedRaffle (public) and seedClanRaffle (clan walled garden) so both
// drum families follow one rule. Mirrored for display in components/Raffles/raffleLimits.ts.
exports.TICKET_PRICE_MIN = 1;
exports.TICKET_PRICE_MAX = 1000;
exports.SEED_STAKE_MIN = 1;
exports.SEED_STAKE_MAX = 1000;
/**
 * assertSeedLimits
 * Whole coins only, 1-1,000 for both ticket price and opening stake. A
 * fractional price would floor to a 0-coin ticket in joinRaffle.
 */
function assertSeedLimits(price, stake) {
    if (typeof price !== 'number' || !Number.isInteger(price) || price < exports.TICKET_PRICE_MIN || price > exports.TICKET_PRICE_MAX) {
        throw new https_1.HttpsError('invalid-argument', `Ticket price must be a whole number from ${exports.TICKET_PRICE_MIN} to ${exports.TICKET_PRICE_MAX.toLocaleString()} coins.`);
    }
    if (typeof stake !== 'number' || !Number.isInteger(stake) || stake < exports.SEED_STAKE_MIN || stake > exports.SEED_STAKE_MAX) {
        throw new https_1.HttpsError('invalid-argument', `Opening stake must be a whole number from ${exports.SEED_STAKE_MIN} to ${exports.SEED_STAKE_MAX.toLocaleString()} coins.`);
    }
}
//# sourceMappingURL=raffleLimits.js.map