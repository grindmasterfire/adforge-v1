"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeMilestoneHandshake = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
/**
 * WORKSTATION_MILESTONES
 * Server-authoritative source of truth for the USD milestone costs per workstation.
 * Mirrors the client-side workstation data configuration exactly.
 */
const WORKSTATION_MILESTONES = {
    A1: 5,
    A2: 10,
    A3: 3,
    A6: 20,
};
/**
 * executeMilestoneHandshake
 * Server-side financial transaction handler for Milestone offers.
 * Validates the user, checks the workstation cost from authoritative server-side map,
 * computes the 20% co-op discount (80% cost), verifies current balance,
 * and executes an atomic ledger transaction (read-before-write) to prevent race conditions.
 */
exports.executeMilestoneHandshake = functions.https.onCall(async (data, context) => {
    // 1. Authentication check
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "Authentication is required to perform the Milestone Handshake.");
    }
    const uid = context.auth.uid;
    const { workstationId, offerName } = data || {};
    // 2. Validate input parameters
    if (!workstationId || !offerName) {
        throw new functions.https.HttpsError("invalid-argument", "The parameters workstationId and offerName are required.");
    }
    // 3. Look up authoritative cost
    const workstationUsd = WORKSTATION_MILESTONES[workstationId];
    if (workstationUsd === undefined) {
        throw new functions.https.HttpsError("invalid-argument", `Workstation ID ${workstationId} has no configured milestone cost on the server.`);
    }
    const db = admin.firestore();
    const userRef = db.collection("users").doc(uid);
    const txRef = userRef.collection("transactions").doc();
    try {
        // 4. Run atomic transaction (Read-Then-Write) to avoid race conditions
        const result = await db.runTransaction(async (transaction) => {
            const userDoc = await transaction.get(userRef);
            if (!userDoc.exists) {
                throw new functions.https.HttpsError("not-found", "Acolyte profile not found.");
            }
            const userData = userDoc.data() || {};
            const walletBalance = userData.wallet_balance || 0;
            // Calculate server-side coin cost: $1 USD = 1000 Coins
            const fullCoinCost = workstationUsd * 1000;
            // Apply 20% discount (80% cost)
            const discountedCost = Math.floor(fullCoinCost * 0.80);
            // Verify sufficient balance
            if (walletBalance < discountedCost) {
                throw new functions.https.HttpsError("failed-precondition", `Insufficient balance. Cost is ${discountedCost} coins, but only ${walletBalance} coins available.`);
            }
            // Perform atomic decrement
            transaction.update(userRef, {
                wallet_balance: admin.firestore.FieldValue.increment(-discountedCost),
            });
            // Write transaction receipt matching the standard ledger format under users/{uid}/transactions
            const transactionReceipt = {
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                type: "SYSTEM",
                delta: -discountedCost,
                message: `[MILESTONE_OFFER] - ${offerName} - CONTRA_CREDIT_APPLIED (20% CO-OP DISCOUNT)`,
                ledger_impact: "WALLET",
                settled: true,
            };
            transaction.set(txRef, transactionReceipt);
            return {
                success: true,
                discountedCost,
            };
        });
        return result;
    }
    catch (error) {
        console.error("Milestone Handshake Transaction Failed:", error);
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        throw new functions.https.HttpsError("internal", error.message || "An error occurred while executing the Milestone Handshake transaction.");
    }
});
//# sourceMappingURL=offerwallMilestone.js.map