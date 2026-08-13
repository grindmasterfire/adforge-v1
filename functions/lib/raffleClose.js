"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeRaffle = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const raffleCloseEdgeCases_1 = require("./raffleCloseEdgeCases");
const raffleForensics_1 = require("./raffleForensics");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * closeRaffle — Cloud Functions Scheduled Function
 * Runs: every 60 seconds ("every 1 minutes")
 * Purpose: Scans for expired 'TURNING' raffles, selects winners, cleaves the pot (75/15/10),
 *          notifies the winner in their private Inbox, logs to Ledger transactions, and
 *          declares the win anonymously on the World Wall.
 * Canon Reference: Closed-loop economy & Equal Dignity Law.
 */
exports.closeRaffle = (0, scheduler_1.onSchedule)({
    schedule: 'every 1 minutes',
}, async () => {
    const db = admin.firestore();
    const nowMs = Date.now();
    // Crash-recovery sweep — before processing new expired drums, flag any drum stuck
    // in CLOSING from a prior run that started paying out but never finished.
    await (0, raffleCloseEdgeCases_1.sweepStaleClosingDrums)(db, 'raffles');
    await (0, raffleCloseEdgeCases_1.sweepStaleClosingDrums)(db, 'clan_raffles');
    // 1. Query for all active raffles whose time has expired
    const expiredRaffles = await db
        .collection('raffles')
        .where('status', '==', 'TURNING')
        .where('end_time', '<=', nowMs)
        .get();
    if (expiredRaffles.empty) {
        return;
    }
    // 2. Process each expired raffle individually in an isolated batch transaction
    for (const raffleDoc of expiredRaffles.docs) {
        const raffleId = raffleDoc.id;
        const raffleData = raffleDoc.data();
        const raffleRef = raffleDoc.ref;
        // Query all ticket entries inside the subcollection
        const ticketsSnap = await raffleRef.collection('tickets').get();
        // Zero entrants — void the drum and refund the seeder's stake (Canon: no drawing
        // ever took place, so nothing was earned or lost).
        if (ticketsSnap.empty) {
            await (0, raffleCloseEdgeCases_1.voidZeroEntrantDrum)(db, raffleRef, raffleData);
            continue;
        }
        // Two-phase status marker — CLOSING before any payout write begins, so a mid-run
        // crash leaves a detectable trail instead of silently vanishing back into TURNING.
        await raffleRef.update({ status: 'CLOSING', closing_started_at: Date.now() });
        // 3. Draw a winner cryptographically (Equal Dignity Law) and split the pot 75/15/10
        const potCoins = Math.floor(raffleData.pool || raffleData.pot || 0);
        const { winnerUid, winningTicketSerial, prizeCoins, vaultCoins, platformCoins, drumHash } = (0, raffleCloseEdgeCases_1.drawWinnerAndComputeShares)(ticketsSnap, potCoins);
        // Compute forensic dataset
        const forensics = (0, raffleForensics_1.computeForensicDataset)(ticketsSnap, winnerUid, raffleData, 'PUBLIC');
        // Winner UID deleted between ticket purchase and draw — the result stands, no
        // re-roll. Jackpot absorbs into the vault since it can't be delivered.
        const winnerSnap = await db.collection('users').doc(winnerUid).get();
        if (!winnerSnap.exists) {
            await (0, raffleCloseEdgeCases_1.handleUnclaimedWinner)(db, raffleRef, winnerUid, prizeCoins, drumHash, winningTicketSerial);
            continue;
        }
        const batch = db.batch();
        // A. Credit the winner's wallet balance
        const winnerUserRef = db.collection('users').doc(winnerUid);
        batch.update(winnerUserRef, {
            wallet_balance: admin.firestore.FieldValue.increment(prizeCoins)
        });
        // B. Append winner transaction ledger entry
        const transactionRef = winnerUserRef.collection('transactions').doc();
        batch.set(transactionRef, {
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            type: 'RAFFLE_WIN',
            delta: prizeCoins,
            message: `RAFFLE_WIN: Claimed 75% jackpot from raffle drum "${raffleData.name || raffleId}"`,
            ledger_impact: 'WALLET',
            settled: true
        });
        // C. Write owner-only winner receipt into their inbox
        const inboxRef = winnerUserRef.collection('inbox').doc();
        batch.set(inboxRef, {
            type: 'RAFFLE_WIN',
            raffleId,
            name: raffleData.name || '',
            price: raffleData.price || 0,
            serial: winningTicketSerial,
            amount_won: prizeCoins,
            pot_coins: potCoins,
            vault_coins: vaultCoins,
            platform_coins: platformCoins,
            drum_hash: drumHash,
            created_at: admin.firestore.FieldValue.serverTimestamp(),
            read: false,
            ...forensics
        });
        // D. Update raffle drum record to closed
        batch.update(raffleRef, {
            status: 'CLOSED',
            winner_uid: winnerUid,
            winning_ticket_hash: winningTicketSerial,
            drum_hash: drumHash,
            prize_coins: prizeCoins,
            vault_coins: vaultCoins,
            platform_coins: platformCoins,
            closed_at: Date.now()
        });
        // E. Broadcast winner announcement to the public world wall anonymously (No PII)
        const wallMsgRef = db.collection('world_wall').doc();
        batch.set(wallMsgRef, {
            author: 'Gembot',
            uid: 'GEMBOT',
            type: 'RAFFLE_WIN',
            room: 'raffle',
            message: `[ GEMBOT SENTINEL ] TICKET ${winningTicketSerial} HAS CLAIMED THE DRUM. DRUM HASH: ${drumHash}.`,
            winning_ticket_hash: winningTicketSerial,
            drum_hash: drumHash,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            created_at: Date.now(),
            ...forensics
        });
        await batch.commit();
    }
    // 6. Query and close all expired active clan_raffles
    const expiredClanRaffles = await db
        .collection('clan_raffles')
        .where('status', '==', 'ACTIVE')
        .where('end_time', '<=', nowMs)
        .get();
    for (const raffleDoc of expiredClanRaffles.docs) {
        const raffleId = raffleDoc.id;
        const raffleData = raffleDoc.data();
        const raffleRef = raffleDoc.ref;
        const ticketsSnap = await raffleRef.collection('tickets').get();
        if (ticketsSnap.empty) {
            await (0, raffleCloseEdgeCases_1.voidZeroEntrantDrum)(db, raffleRef, raffleData);
            continue;
        }
        await raffleRef.update({ status: 'CLOSING', closing_started_at: Date.now() });
        const potCoins = Math.floor(raffleData.pool || raffleData.pot || 0);
        const { winnerUid, winningTicketSerial, prizeCoins, vaultCoins, platformCoins, drumHash } = (0, raffleCloseEdgeCases_1.drawWinnerAndComputeShares)(ticketsSnap, potCoins);
        // Compute forensic dataset
        const forensics = (0, raffleForensics_1.computeForensicDataset)(ticketsSnap, winnerUid, raffleData, 'CLAN');
        const winnerSnap = await db.collection('users').doc(winnerUid).get();
        if (!winnerSnap.exists) {
            await (0, raffleCloseEdgeCases_1.handleUnclaimedWinner)(db, raffleRef, winnerUid, prizeCoins, drumHash, winningTicketSerial);
            continue;
        }
        const batch = db.batch();
        const winnerUserRef = db.collection('users').doc(winnerUid);
        batch.update(winnerUserRef, {
            wallet_balance: admin.firestore.FieldValue.increment(prizeCoins)
        });
        const transactionRef = winnerUserRef.collection('transactions').doc();
        batch.set(transactionRef, {
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            type: 'RAFFLE_WIN',
            delta: prizeCoins,
            message: `RAFFLE_WIN: Claimed 75% jackpot from alliance raffle drum "${raffleData.name || raffleId}"`,
            ledger_impact: 'WALLET',
            settled: true
        });
        const inboxRef = winnerUserRef.collection('inbox').doc();
        batch.set(inboxRef, {
            type: 'RAFFLE_WIN',
            raffleId,
            name: raffleData.name || '',
            price: raffleData.price || 0,
            serial: winningTicketSerial,
            amount_won: prizeCoins,
            pot_coins: potCoins,
            vault_coins: vaultCoins,
            platform_coins: platformCoins,
            drum_hash: drumHash,
            created_at: admin.firestore.FieldValue.serverTimestamp(),
            read: false,
            ...forensics
        });
        batch.update(raffleRef, {
            status: 'CLOSED',
            winner_uid: winnerUid,
            winning_ticket_hash: winningTicketSerial,
            drum_hash: drumHash,
            prize_coins: prizeCoins,
            vault_coins: vaultCoins,
            platform_coins: platformCoins,
            closed_at: Date.now()
        });
        const histRef = db.collection('clan_raffle_history').doc(raffleId);
        batch.set(histRef, {
            clan_id: raffleData.clan_id,
            drum: raffleData.name || 'UNKNOWN_DRUM',
            hash: winningTicketSerial,
            jackpot: prizeCoins,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
        const wallMsgRef = db.collection('world_wall').doc();
        batch.set(wallMsgRef, {
            author: 'Gembot',
            uid: 'GEMBOT',
            type: 'RAFFLE_WIN',
            room: 'raffle',
            message: `[ GEMBOT SENTINEL ] ALLIANCE TICKET ${winningTicketSerial} HAS CLAIMED THE DRUM. DRUM HASH: ${drumHash}.`,
            winning_ticket_hash: winningTicketSerial,
            drum_hash: drumHash,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            created_at: Date.now(),
            ...forensics
        });
        await batch.commit();
    }
    return;
});
//# sourceMappingURL=raffleClose.js.map