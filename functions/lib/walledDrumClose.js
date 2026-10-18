"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeWalledDrums = closeWalledDrums;
const admin = require("firebase-admin");
const gembotAnnounce_1 = require("./gembotAnnounce");
const drawWinner_1 = require("./drawWinner");
const raffleCloseEdgeCases_1 = require("./raffleCloseEdgeCases");
const raffleForensics_1 = require("./raffleForensics");
const raffleWinHold_1 = require("./raffleWinHold");
/**
 * closeWalledDrums
 * Draws every expired ACTIVE drum in a walled collection (clan or crew) with
 * the same 75/15/10 split as public drums. Called by closeRaffle each minute.
 */
async function closeWalledDrums(db, nowMs, scope) {
    const expired = await db
        .collection(scope.collection)
        .where('status', '==', 'ACTIVE')
        .where('end_time', '<=', nowMs)
        .get();
    for (const raffleDoc of expired.docs) {
        const raffleId = raffleDoc.id;
        const raffleData = raffleDoc.data();
        const raffleRef = raffleDoc.ref;
        const ticketsSnap = await raffleRef.collection('tickets').get();
        if (ticketsSnap.empty) {
            await (0, raffleCloseEdgeCases_1.voidZeroEntrantDrum)(db, raffleRef, raffleData);
            continue;
        }
        // CLOSING marks a payout in progress so the crash sweep can find it
        await raffleRef.update({ status: 'CLOSING', closing_started_at: Date.now() });
        const potCoins = Math.floor(raffleData.pool || raffleData.pot || 0);
        const { winnerUid, winningTicketSerial, prizeCoins, vaultCoins, platformCoins, drumHash } = (0, raffleCloseEdgeCases_1.drawWinnerAndComputeShares)(ticketsSnap, potCoins);
        const forensics = (0, raffleForensics_1.computeForensicDataset)(ticketsSnap, winnerUid, raffleData, scope.drumType);
        const winnerUserRef = db.collection('users').doc(winnerUid);
        const winnerSnap = await winnerUserRef.get();
        if (!winnerSnap.exists) {
            await (0, raffleCloseEdgeCases_1.handleUnclaimedWinner)(db, raffleRef, winnerUid, prizeCoins, drumHash, winningTicketSerial);
            continue;
        }
        const batch = db.batch();
        // Jackpot is held 24h before it reaches the wallet (raffleWinHold.ts)
        (0, raffleWinHold_1.holdRaffleWin)(batch, winnerUserRef, prizeCoins, `RAFFLE_WIN: Claimed 75% jackpot from ${scope.label} raffle drum "${raffleData.name || raffleId}"`, raffleId);
        batch.set(winnerUserRef.collection('inbox').doc(), {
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
        // Winner identity stays server-side; the drum doc keeps hashes only
        batch.set((0, drawWinner_1.drawWinnerRef)(db, scope.collection, raffleId), (0, drawWinner_1.drawWinnerRecord)(scope.collection, raffleId, winnerUid));
        batch.update(raffleRef, {
            status: 'CLOSED',
            winning_ticket_hash: winningTicketSerial,
            drum_hash: drumHash,
            prize_coins: prizeCoins,
            vault_coins: vaultCoins,
            platform_coins: platformCoins,
            closed_at: Date.now()
        });
        batch.set(db.collection(scope.history).doc(raffleId), {
            [scope.scopeField]: raffleData[scope.scopeField],
            drum: raffleData.name || 'UNKNOWN_DRUM',
            hash: winningTicketSerial,
            jackpot: prizeCoins,
            timestamp: admin.firestore.FieldValue.serverTimestamp()
        });
        // Anonymous wall notice — ticket serial only, no name
        batch.set((0, gembotAnnounce_1.gembotPostRef)(db), {
            author: 'Gembot',
            uid: 'GEMBOT',
            type: 'RAFFLE_WIN',
            room: 'raffle',
            // content = the announcement text (read by ThreadEngine; posts carry no 'message')
            ...(0, gembotAnnounce_1.gembotPostFields)(`[ GEMBOT SENTINEL ] ${scope.label.toUpperCase()} TICKET ${winningTicketSerial} HAS CLAIMED THE DRUM. DRUM HASH: ${drumHash}.`),
            winning_ticket_hash: winningTicketSerial,
            drum_hash: drumHash,
            created_at: Date.now(),
            ...forensics
        });
        await batch.commit();
    }
}
//# sourceMappingURL=walledDrumClose.js.map