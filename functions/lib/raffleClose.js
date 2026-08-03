"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeRaffle = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const crypto = require("crypto");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * closeRaffle — Cloud Functions PubSub Scheduled Function
 * Runs: every 60 seconds ("every 1 minutes")
 * Purpose: Scans for expired 'TURNING' raffles, selects winners, cleaves the pot (75/15/10),
 *          notifies the winner in their private Inbox, logs to Ledger transactions, and
 *          declares the win anonymously on the World Wall.
 * Canon Reference: Closed-loop economy & Equal Dignity Law.
 */
exports.closeRaffle = functions.pubsub
    .schedule('every 1 minutes')
    .onRun(async (context) => {
    const db = admin.firestore();
    const nowMs = Date.now();
    // 1. Query for all active raffles whose time has expired
    const expiredRaffles = await db
        .collection('raffles')
        .where('status', '==', 'TURNING')
        .where('end_time', '<=', nowMs)
        .get();
    if (expiredRaffles.empty) {
        return null;
    }
    // 2. Process each expired raffle individually in an isolated batch transaction
    for (const raffleDoc of expiredRaffles.docs) {
        const raffleId = raffleDoc.id;
        const raffleData = raffleDoc.data();
        const raffleRef = raffleDoc.ref;
        // Query all ticket entries inside the subcollection
        const ticketsSnap = await raffleRef.collection('tickets').get();
        // If zero participants, close the drum silently and skip
        if (ticketsSnap.empty) {
            await raffleRef.update({
                status: 'CLOSED',
                closed_at: Date.now(),
                system_note: 'CLOSED: Zero tickets registered.'
            });
            continue;
        }
        // 3. Draw a winner cryptographically using crypto.randomInt (Equal Dignity Law)
        const ticketsCount = ticketsSnap.docs.length;
        const winnerIndex = crypto.randomInt(0, ticketsCount);
        const winningTicketDoc = ticketsSnap.docs[winnerIndex];
        const winningTicketData = winningTicketDoc.data();
        const winnerUid = winningTicketData.uid;
        const winningTicketSerial = winningTicketData.serial;
        // 4. Calculate pot value and split partitions (Math.floor only, no decimals)
        const potCoins = Math.floor(raffleData.pool || raffleData.pot || 0);
        const prizeCoins = Math.floor(potCoins * 0.75);
        const vaultCoins = Math.floor(potCoins * 0.15);
        const platformCoins = potCoins - prizeCoins - vaultCoins; // Assign balance to house
        // Hash all ticket serials concatenated for forensic verification
        const ticketSerials = ticketsSnap.docs.map((t) => t.data().serial || '').filter(Boolean);
        const concatenatedSerials = ticketSerials.join('');
        const drumHash = crypto.createHash('sha256').update(concatenatedSerials).digest('hex').toUpperCase();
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
            read: false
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
            created_at: Date.now()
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
            await raffleRef.update({
                status: 'CLOSED',
                closed_at: Date.now(),
                system_note: 'CLOSED: Zero tickets registered.'
            });
            continue;
        }
        const ticketsCount = ticketsSnap.docs.length;
        const winnerIndex = crypto.randomInt(0, ticketsCount);
        const winningTicketDoc = ticketsSnap.docs[winnerIndex];
        const winningTicketData = winningTicketDoc.data();
        const winnerUid = winningTicketData.uid;
        const winningTicketSerial = winningTicketData.serial;
        const potCoins = Math.floor(raffleData.pool || raffleData.pot || 0);
        const prizeCoins = Math.floor(potCoins * 0.75);
        const vaultCoins = Math.floor(potCoins * 0.15);
        const platformCoins = potCoins - prizeCoins - vaultCoins;
        const ticketSerials = ticketsSnap.docs.map((t) => t.data().serial || '').filter(Boolean);
        const concatenatedSerials = ticketSerials.join('');
        const drumHash = crypto.createHash('sha256').update(concatenatedSerials).digest('hex').toUpperCase();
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
            read: false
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
            created_at: Date.now()
        });
        await batch.commit();
    }
    return null;
});
//# sourceMappingURL=raffleClose.js.map