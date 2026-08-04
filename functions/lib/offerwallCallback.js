"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offerwallCallback = void 0;
const https_1 = require("firebase-functions/v2/https");
const functions = require("firebase-functions"); // legacy functions.config()/logger access only
const admin = require("firebase-admin");
const crypto = require("crypto");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * @@docblock
 * offerwallCallback — HTTPS onRequest Cloud Function
 * Purpose: Receives server-to-server postback requests from sponsor networks.
 * Methods: Supports GET and POST methods.
 * Security: Validates requester signatures using MD5 hashes.
 */
exports.offerwallCallback = (0, https_1.onRequest)({ secrets: ["OFFERWALL_SECRET_KEY"] }, async (req, res) => {
    try {
        // 1. Gather input parameters from URL queries or request body
        const uid = req.query.uid || req.body?.uid;
        const amountStr = req.query.amount || req.body?.amount;
        const offer_name = req.query.offer_name || req.body?.offer_name;
        const transaction_id = req.query.transaction_id || req.body?.transaction_id;
        const signature = req.query.signature || req.body?.signature;
        // 2. Validate essential fields
        const amount = Math.floor(Number(amountStr));
        if (!uid || !amountStr || isNaN(amount) || amount <= 0 || !transaction_id || !signature) {
            res.status(400).send('BAD_REQUEST');
            return;
        }
        // 3. Authenticate sender signature with injected secret or legacy config
        const secretKey = process.env.OFFERWALL_SECRET_KEY || functions.config().offerwall?.secret_key;
        if (!secretKey) {
            functions.logger.error('OFFERWALL_SECRET_KEY is not configured in process.env or functions.config');
            res.status(500).send('SERVER_CONFIGURATION_ERROR');
            return;
        }
        // Hash rule: md5(transaction_id + OFFERWALL_SECRET_KEY)
        const computedSignature = crypto
            .createHash('md5')
            .update(String(transaction_id) + secretKey)
            .digest('hex');
        if (computedSignature.toLowerCase() !== String(signature).toLowerCase()) {
            functions.logger.warn(`Unauthorized offerwall postback attempt. Provided: ${signature}, Computed: ${computedSignature}`);
            res.status(401).send('UNAUTHORIZED');
            return;
        }
        const db = admin.firestore();
        // 4. Idempotency Guard check - prevent duplicate credits
        const txRef = db.collection('offerwall_transactions').doc(String(transaction_id));
        const txSnap = await txRef.get();
        if (txSnap.exists) {
            functions.logger.info(`Duplicate postback received for transaction ${transaction_id}. Yielding success.`);
            res.status(200).send('1');
            return;
        }
        // 5. Execute ledger updates atomically via write batch
        const batch = db.batch();
        // Set transaction marker
        batch.set(txRef, {
            uid: String(uid),
            amount: amount,
            offer_name: String(offer_name || 'UNKNOWN OFFER'),
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            settled: true
        });
        // Increment user balance
        const userRef = db.collection('users').doc(String(uid));
        batch.update(userRef, {
            wallet_balance: admin.firestore.FieldValue.increment(amount)
        });
        // Write audit trail
        const userTxRef = userRef.collection('transactions').doc();
        batch.set(userTxRef, {
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            type: 'OFFERWALL',
            delta: amount,
            ledger_impact: 'WALLET',
            message: `OFFERWALL CREDIT: ${offer_name || 'UNKNOWN OFFER'}`,
            settled: true
        });
        await batch.commit();
        functions.logger.info(`Successfully credited ${amount} coins to user ${uid} from offer: ${offer_name}`);
        res.status(200).send('1');
    }
    catch (error) {
        functions.logger.error('Error processing offerwall callback:', error);
        res.status(500).send('INTERNAL_SERVER_ERROR');
    }
});
//# sourceMappingURL=offerwallCallback.js.map