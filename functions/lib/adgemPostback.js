"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adgemPostback = void 0;
const https_1 = require("firebase-functions/v2/https");
const functions = require("firebase-functions"); // legacy logger access only
const admin = require("firebase-admin");
const crypto = require("crypto");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// AdGem's public App ID for this integration (not a secret — safe as a source constant).
const ADGEM_APP_ID = '33142';
// The public path segment of the Postback URL configured in the AdGem dashboard.
// Cloud Functions v2 routes a single-function service's container at its root path,
// so req.originalUrl only ever contains "/?query..." — the "/adgemPostback" segment
// AdGem actually hashed is stripped before it reaches this code. We must add it back
// by hand to reconstruct the exact URL AdGem signed, or every real postback fails.
const ADGEM_POSTBACK_PATH = '/adgemPostback';
/**
 * @@docblock
 * adgemPostback — HTTPS onRequest Cloud Function (GET)
 * Purpose: Receives AdGem's server-to-server v2 reward postback and credits
 *          the completing player's escrow (not wallet — see settleArrears.ts).
 * Verification: AdGem's v2 GET scheme signs the *entire* postback URL (query
 *          string included) minus the `verifier` param itself, using
 *          HMAC-SHA256 with the publisher's Postback Key. We must rebuild
 *          that exact URL server-side and re-hash it to confirm the request
 *          truly came from AdGem and was not forged or tampered with.
 *          Reference: https://docs.adgem.com/docs/integrate/reward-mechanism/postbacks-v3
 *          ("Postback Hashing (v2 - GET Requests)" section).
 */
exports.adgemPostback = (0, https_1.onRequest)({ secrets: ['ADGEM_POSTBACK_KEY'] }, async (req, res) => {
    try {
        // 1. Only GET is a valid transport for AdGem's v2 postback scheme.
        if (req.method !== 'GET') {
            res.status(400).send('BAD_REQUEST: expected GET');
            return;
        }
        // 2. Gather the fields AdGem sends on every v2 reward postback.
        const requestId = req.query.request_id;
        const playerId = req.query.player_id;
        const amountRaw = req.query.amount;
        const payoutRaw = req.query.payout;
        const verifier = req.query.verifier;
        const appId = req.query.app_id;
        // 3. Validate presence/shape before doing any crypto or Firestore work.
        const amount = Math.floor(Number(amountRaw));
        if (!requestId || typeof requestId !== 'string' ||
            !playerId || typeof playerId !== 'string' ||
            !verifier || typeof verifier !== 'string' ||
            !appId || typeof appId !== 'string' ||
            !amountRaw || isNaN(amount) || amount <= 0) {
            res.status(400).send('BAD_REQUEST: missing or malformed parameters');
            return;
        }
        // 4. Sanity-check the postback is actually for our AdGem app.
        if (appId !== ADGEM_APP_ID) {
            functions.logger.warn(`AdGem postback app_id mismatch. Received: ${appId}`);
            res.status(400).send('BAD_REQUEST: app_id mismatch');
            return;
        }
        // 5. Load the postback secret bound via Secret Manager.
        const postbackKey = process.env.ADGEM_POSTBACK_KEY;
        if (!postbackKey) {
            functions.logger.error('ADGEM_POSTBACK_KEY is not configured in process.env');
            res.status(500).send('SERVER_CONFIGURATION_ERROR');
            return;
        }
        // 6. Rebuild the exact request URL AdGem signed: same protocol, host,
        //    and query string, but with the `verifier` param stripped — per
        //    AdGem's documented v2 verification steps. The path is taken from
        //    ADGEM_POSTBACK_PATH rather than req.originalUrl (see comment above).
        const protocol = 'https';
        const host = req.get('host');
        const queryStart = req.originalUrl.indexOf('?');
        const queryString = queryStart === -1 ? '' : req.originalUrl.slice(queryStart);
        const fullUrl = new URL(`${protocol}://${host}${ADGEM_POSTBACK_PATH}${queryString}`);
        fullUrl.searchParams.delete('verifier');
        // 7. HMAC-SHA256 the hashless URL with our postback key and compare.
        const computedVerifier = crypto
            .createHmac('sha256', postbackKey)
            .update(fullUrl.href)
            .digest('hex');
        // Constant-time comparison to avoid leaking the correct hash via timing.
        const expected = Buffer.from(computedVerifier, 'utf8');
        const received = Buffer.from(verifier, 'utf8');
        const isValid = expected.length === received.length &&
            crypto.timingSafeEqual(expected, received);
        if (!isValid) {
            functions.logger.warn(`Invalid AdGem postback verifier for request_id ${requestId}`);
            res.status(400).send('BAD_REQUEST: invalid verifier');
            return;
        }
        const db = admin.firestore();
        // 8. Idempotency guard — postback systems commonly retry on timeout or
        //    non-200 responses, so the same request_id can arrive more than
        //    once. Without this, a retried postback would double-credit the
        //    player's wallet.
        const postbackRef = db.collection('adgem_postbacks').doc(requestId);
        // 9. Credit escrow and record the postback marker + audit entry in one
        //    batch. create() (not set) makes the marker the lock: if two retries
        //    land together, the second batch fails ALREADY_EXISTS as a whole and
        //    credits nothing (a read-then-write check could pass for both).
        const batch = db.batch();
        batch.create(postbackRef, {
            player_id: playerId,
            amount,
            payout: payoutRaw ? Number(payoutRaw) : null,
            app_id: appId,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
        const userRef = db.collection('users').doc(playerId);
        batch.update(userRef, {
            escrow_balance: admin.firestore.FieldValue.increment(amount)
        });
        // Keyed by AdGem's request_id so a clawback for that request can be
        // found and marked reversed. settled:false = waiting for AdGem to pay
        // AdForge; settleArrears banks it only after that (escrowNetworks.ts).
        const userTxRef = userRef.collection('transactions').doc(`ADGEM_${requestId}`);
        batch.set(userTxRef, {
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            type: 'ADGEM_OFFERWALL',
            delta: amount,
            ledger_impact: 'ESCROW',
            message: `ADGEM CREDIT: request ${requestId}`,
            request_id: requestId,
            settled: false
        });
        try {
            await batch.commit();
        }
        catch (err) {
            if (err?.code === 6 || err?.code === 'already-exists') {
                functions.logger.info(`Duplicate AdGem postback received for request_id ${requestId}. Yielding success.`);
                res.status(200).send('OK');
                return;
            }
            throw err;
        }
        functions.logger.info(`Successfully credited ${amount} coins to player ${playerId} from AdGem request ${requestId}`);
        res.status(200).send('OK');
    }
    catch (error) {
        functions.logger.error('Error processing AdGem postback:', error);
        res.status(500).send('INTERNAL_SERVER_ERROR');
    }
});
//# sourceMappingURL=adgemPostback.js.map