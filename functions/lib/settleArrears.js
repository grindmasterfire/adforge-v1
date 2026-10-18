"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settleArrears = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const summitMultiplier_1 = require("./summitMultiplier");
const streak_1 = require("./streak");
const escrowNetworks_1 = require("./escrowNetworks");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// Keeps one banking transaction well under Firestore's 500-write limit
const MAX_ENTRIES_PER_BANK = 200;
/**
 * settleArrears — "banking"
 * Moves sponsor-paid escrow into the wallet with the server multiplier, and
 * turns base offerwall coins into power. Escrow is only bankable once its sponsor
 * network has paid AdForge for it (escrowNetworks.ts); reversed (clawed-back)
 * entries are voided out of escrow instead. Everything runs in one transaction
 * so two concurrent calls can never settle the same entry twice. Also
 * releases raffle wins whose 24h hold is over (raffleWinHold.ts).
 */
exports.settleArrears = (0, https_1.onCall)(async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new https_1.HttpsError('unauthenticated', 'USER_AUTH_REQUIRED');
    }
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    const paidThrough = await (0, escrowNetworks_1.loadPaidThrough)(db);
    const escrowQuery = userRef.collection('transactions')
        .where('ledger_impact', '==', 'ESCROW')
        .where('settled', '==', false)
        .limit(MAX_ENTRIES_PER_BANK);
    // Raffle wins held 24h (raffleWinHold.ts) — released here, at 1.00x
    const pendingQuery = userRef.collection('transactions')
        .where('ledger_impact', '==', 'PENDING')
        .where('settled', '==', false)
        .limit(MAX_ENTRIES_PER_BANK);
    const result = await db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
            throw new https_1.HttpsError('not-found', 'USER_RECORD_NOT_FOUND');
        }
        const userData = userSnap.data() || {};
        const crewId = userData.crew_id || null;
        const crewRef = crewId ? db.collection('crews').doc(crewId) : null;
        const [entriesSnap, pendingSnap, crewSnap] = await Promise.all([
            tx.get(escrowQuery),
            tx.get(pendingQuery),
            crewRef ? tx.get(crewRef) : Promise.resolve(null)
        ]);
        const nowMs = Date.now();
        // Never move more than the escrow the server actually credited
        let remainingEscrow = Math.max(0, Math.floor(userData.escrow_balance || 0));
        let settledBase = 0;
        let powerBase = 0; // offerwall share of settledBase
        let voidedBase = 0;
        for (const entry of entriesSnap.docs) {
            const d = entry.data();
            const base = Math.floor(Number(d.delta) || 0);
            const network = escrowNetworks_1.ESCROW_TYPE_NETWORK[d.type];
            // Only Cloud-Function-written types may bank (clients cannot create transactions)
            if (!network || base <= 0 || base > remainingEscrow)
                continue;
            if (d.reversed === true) {
                // Sponsor clawed it back before paying: drop it from escrow, never pay it
                tx.update(entry.ref, { settled: true, voided: true, settled_at: nowMs });
                remainingEscrow -= base;
                voidedBase += base;
                continue;
            }
            const earnedMs = d.timestamp?.toMillis?.() || 0;
            if (!earnedMs || earnedMs > (paidThrough[network] || 0))
                continue; // sponsor hasn't paid for it yet
            tx.update(entry.ref, { settled: true, settled_at: nowMs });
            remainingEscrow -= base;
            settledBase += base;
            if (escrowNetworks_1.POWER_TYPES.has(d.type))
                powerBase += base;
        }
        // Release raffle wins whose 24h hold is over — no multiplier, never power
        let remainingPending = Math.max(0, Math.floor(userData.pending_winnings || 0));
        let released = 0;
        for (const entry of pendingSnap.docs) {
            const d = entry.data();
            const coins = Math.floor(Number(d.delta) || 0);
            if (d.type !== 'RAFFLE_WIN' || coins <= 0 || coins > remainingPending)
                continue;
            if (!(Number(d.release_at) <= nowMs))
                continue;
            tx.update(entry.ref, { settled: true, ledger_impact: 'WALLET', settled_at: nowMs });
            remainingPending -= coins;
            released += coins;
        }
        if (settledBase === 0 && voidedBase === 0 && released === 0) {
            return { settledBase: 0, bonus: 0, voidedBase: 0, released: 0 };
        }
        const crewData = crewSnap && crewSnap.exists ? crewSnap.data() : undefined;
        const multiplier = (0, summitMultiplier_1.calculateSummitMultiplier)((0, streak_1.liveStreak)(userData, nowMs), // a Ghost's stale streak earns nothing
        userData.referral_points || 0, !!crewData, (0, summitMultiplier_1.rollingCrewPower)(crewData, nowMs));
        // The multiplier boosts offerwall production only; raffle-type wins bank at 1.00x
        const bonus = Math.floor(powerBase * multiplier) - powerBase;
        const totalPaid = settledBase + bonus;
        // Power = base offerwall coins only; the multiplier bonus and raffle-type
        // wins (Breadloop) never become power
        tx.update(userRef, {
            escrow_balance: firestore_1.FieldValue.increment(-(settledBase + voidedBase)),
            wallet_balance: firestore_1.FieldValue.increment(totalPaid + released),
            pending_winnings: firestore_1.FieldValue.increment(-released),
            power: firestore_1.FieldValue.increment(powerBase)
        });
        if (crewRef && crewData && powerBase > 0) {
            // Feeds the crew's 30-day rolling production (Crew Delta)
            // Rewrite (not arrayUnion) so entries past the 30-day window are pruned —
            // they no longer count, and an append-only log would outgrow the 1 MiB doc
            const recent = (Array.isArray(crewData.power_log) ? crewData.power_log : [])
                .filter((e) => e.ts >= nowMs - 30 * 24 * 60 * 60 * 1000);
            tx.update(crewRef, {
                total_power: firestore_1.FieldValue.increment(powerBase),
                power_log: [...recent, { power: powerBase, ts: nowMs, uid }]
            });
        }
        // Canon: two receipts per banking event — base at 1.00x, then the bonus
        const ledger = userRef.collection('transactions');
        if (settledBase > 0) {
            tx.set(ledger.doc(), {
                timestamp: firestore_1.FieldValue.serverTimestamp(),
                type: 'SETTLEMENT',
                delta: settledBase,
                message: `BANKED: ${settledBase} COINS AT 1.00x`,
                ledger_impact: 'WALLET',
                settled: true
            });
        }
        if (bonus > 0) {
            tx.set(ledger.doc(), {
                timestamp: firestore_1.FieldValue.serverTimestamp(),
                type: 'SETTLEMENT_BONUS',
                delta: bonus,
                message: `ARREARS BONUS: +${bonus} COINS (${multiplier.toFixed(4)}x)`,
                ledger_impact: 'WALLET',
                settled: true
            });
        }
        return { settledBase, bonus, voidedBase, released };
    });
    return { success: true, ...result };
});
//# sourceMappingURL=settleArrears.js.map