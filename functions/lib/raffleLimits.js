"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROYALTY_STAKE_MAX = exports.ROYALTY_PRICE_MAX = exports.SEED_STAKE_MAX = exports.SEED_STAKE_MIN = exports.TICKET_PRICE_MAX = exports.TICKET_PRICE_MIN = void 0;
exports.assertSeedLimits = assertSeedLimits;
const https_1 = require("firebase-functions/v2/https");
// Shared by seedRaffle, seedClanRaffle and seedCrewRaffle so every drum family
// follows one rule. Mirrored for display in components/Raffles/raffleLimits.ts.
exports.TICKET_PRICE_MIN = 1;
exports.TICKET_PRICE_MAX = 1000;
exports.SEED_STAKE_MIN = 1;
exports.SEED_STAKE_MAX = 1000;
// Royalty drums (smaller, ranked-only group) get a higher ceiling on both
exports.ROYALTY_PRICE_MAX = 10000;
exports.ROYALTY_STAKE_MAX = 10000;
/**
 * assertSeedLimits
 * Whole coins only. 1-1,000 for ticket price and opening stake, or 1-10,000
 * on a Royalty drum. A fractional price would floor to a 0-coin ticket in joinRaffle.
 */
function assertSeedLimits(price, stake, royalty = false) {
    const priceMax = royalty ? exports.ROYALTY_PRICE_MAX : exports.TICKET_PRICE_MAX;
    const stakeMax = royalty ? exports.ROYALTY_STAKE_MAX : exports.SEED_STAKE_MAX;
    if (typeof price !== 'number' || !Number.isInteger(price) || price < exports.TICKET_PRICE_MIN || price > priceMax) {
        throw new https_1.HttpsError('invalid-argument', `Ticket price must be a whole number from ${exports.TICKET_PRICE_MIN} to ${priceMax.toLocaleString()} coins.`);
    }
    if (typeof stake !== 'number' || !Number.isInteger(stake) || stake < exports.SEED_STAKE_MIN || stake > stakeMax) {
        throw new https_1.HttpsError('invalid-argument', `Opening stake must be a whole number from ${exports.SEED_STAKE_MIN} to ${stakeMax.toLocaleString()} coins.`);
    }
}
//# sourceMappingURL=raffleLimits.js.map