"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.destinationKey = exports.PAYOUT_METHODS = void 0;
exports.normalizeDestination = normalizeDestination;
const https_1 = require("firebase-functions/v2/https");
const crypto = require("crypto");
exports.PAYOUT_METHODS = ['PAYPAL', 'VENMO', 'CASHAPP', 'GOOGLE_PLAY'];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/;
/**
 * normalizeDestination
 * Where the money goes, in one canonical form per method so the same account
 * can't be registered twice with different spelling (case, missing @ or $).
 */
function normalizeDestination(method, raw) {
    const v = String(raw || '').trim().toLowerCase();
    if (method === 'PAYPAL' || method === 'GOOGLE_PLAY') {
        if (EMAIL.test(v))
            return v;
        throw new https_1.HttpsError('invalid-argument', 'Enter the email address for this payout.');
    }
    if (method === 'VENMO') {
        const h = v.replace(/^@/, '');
        if (/^[a-z0-9_-]{5,30}$/.test(h))
            return `@${h}`;
        throw new https_1.HttpsError('invalid-argument', 'Enter your Venmo @username.');
    }
    if (method === 'CASHAPP') {
        const h = v.replace(/^\$/, '');
        if (/^[a-z][a-z0-9_-]{0,19}$/.test(h))
            return `$${h}`;
        throw new https_1.HttpsError('invalid-argument', 'Enter your Cash App $cashtag.');
    }
    throw new https_1.HttpsError('invalid-argument', 'A valid payout method is required.');
}
/** Doc id for payout_destinations: hashed so the raw handle isn't the key. */
const destinationKey = (method, normalized) => crypto.createHash('sha256').update(`${method}:${normalized}`).digest('hex');
exports.destinationKey = destinationKey;
//# sourceMappingURL=payoutDestination.js.map