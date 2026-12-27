"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeBreadloopWindow = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const drawWinner_1 = require("./drawWinner");
const gembotAnnounce_1 = require("./gembotAnnounce");
const admin = require("firebase-admin");
const crypto = require("crypto");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * closeBreadloopWindow
 * Purpose: Scheduled function. Runs every 10 minutes. Finds all
 * OPEN windows whose window_end has passed, runs the 75/15/10
 * sealed-room cleave across confirmed seats where liveness_passed
 * is true, credits winner escrow, closes window.
 * Solo window (1 confirmed seat): winner automatically.
 * Empty window (0 seats): closes silently, no raffle.
 * Canon Reference: Breadloop V2 — server closes windows.
 * Two waterfalls: seat confirm already applied Waterfall 1 (gross
 * sponsor revenue - costs = net, 90% members funds the pot). Close
 * applies Waterfall 2, the raffle settlement: 75% jackpot / 15%
 * retained earnings (Vault) / 10% house.
 */
exports.closeBreadloopWindow = (0, scheduler_1.onSchedule)({
    schedule: 'every 10 minutes',
}, async () => {
    const db = admin.firestore();
    // window_end is curtain time — the show (75s theater + liveness) runs AFTER it.
    // Drawing at window_end closed every window before any seat could pass
    // liveness, so no one was ever eligible. Wait out a grace period first;
    // the client stops launching shows at 3 min (CLIENT_SHOW_GRACE_MS) and the
    // last liveness check is accepted at 330s (breadloopRecord.ts).
    const SHOW_GRACE_MS = 6 * 60 * 1000;
    const cutoff = admin.firestore.Timestamp.fromMillis(Date.now() - SHOW_GRACE_MS);
    // Find all OPEN windows whose show grace period has fully elapsed
    const expiredWindows = await db
        .collection('breadloop_windows')
        .where('status', '==', 'OPEN')
        .where('window_end', '<=', cutoff)
        .get();
    if (expiredWindows.empty)
        return;
    for (const windowDoc of expiredWindows.docs) {
        const windowData = windowDoc.data();
        const windowRef = windowDoc.ref;
        const potCoins = windowData.pot_coins || 0;
        // Fetch all seats for this window
        const seatsSnap = await windowRef.collection('seats').get();
        // Filter to only liveness-passed seats for raffle eligibility
        const eligibleSeats = seatsSnap.docs.filter(s => s.data().liveness_passed === true);
        // Empty window — close silently
        if (eligibleSeats.length === 0 || potCoins === 0) {
            await windowRef.update({ status: 'CLOSED' });
            continue;
        }
        // Pick winner — crypto.randomInt is a CSPRNG that rejection-samples
        // internally, so it stays unbiased on non-power-of-2 pool sizes.
        // Math.random() is not acceptable for a sweepstakes draw.
        const winnerIndex = crypto.randomInt(0, eligibleSeats.length);
        const winnerSeat = eligibleSeats[winnerIndex];
        const winnerUid = winnerSeat.data().uid;
        // Generate cryptographic verification hashes under Privacy Canon (no identity leak)
        const windowId = windowDoc.id;
        const winningTicketHash = crypto
            .createHash('sha256')
            .update(`${windowId}:${winnerUid}:${Date.now()}`)
            .digest('hex');
        const drumInput = eligibleSeats
            .map(s => s.data().uid)
            .sort()
            .join(':') + `:${potCoins}:${Date.now()}`;
        const drumHash = crypto
            .createHash('sha256')
            .update(drumInput)
            .digest('hex');
        // 75/15/10 cleave, same formula as raffle drums: jackpot ceils,
        // vault floors, platform takes the remainder (no phantom coins)
        const prizeCoins = Math.min(potCoins, Math.ceil(potCoins * 0.75));
        const vaultCoins = Math.floor(potCoins * 0.15);
        const platformCoins = potCoins - prizeCoins - vaultCoins;
        const winnerRef = db.collection('users').doc(winnerUid);
        // One transaction re-checks OPEN so an overlapping or retried run can
        // never credit the same window's escrow twice
        await db.runTransaction(async (batch) => {
            const fresh = await batch.get(windowRef);
            if (fresh.data()?.status !== 'OPEN')
                return;
            // Breadloop pots are sponsor money: the win waits in escrow until the
            // ad network pays AdForge, then banks like offerwall coins (settleArrears.ts)
            batch.update(winnerRef, {
                escrow_balance: admin.firestore.FieldValue.increment(prizeCoins)
            });
            batch.set(winnerRef.collection('transactions').doc(`BREADLOOP_${windowId}`), {
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                type: 'BREADLOOP_WIN',
                delta: prizeCoins,
                ledger_impact: 'ESCROW',
                message: `BREADLOOP WIN: window ${windowId} — held until the sponsor pays`,
                window_id: windowId,
                settled: false
            });
            // Window docs are member-readable: the winner is recorded privately
            batch.set((0, drawWinner_1.drawWinnerRef)(db, 'breadloop_windows', windowId), (0, drawWinner_1.drawWinnerRecord)('breadloop_windows', windowId, winnerUid));
            // Close window with full settlement record and cryptographic hashes
            batch.update(windowRef, {
                status: 'CLOSED',
                prize_coins: prizeCoins,
                vault_coins: vaultCoins,
                platform_coins: platformCoins,
                winning_ticket_hash: winningTicketHash,
                drum_hash: drumHash
            });
            // Write win confirmation ticket to winner's personal inbox (owner-only access, server-write)
            const inboxRef = db
                .collection('users')
                .doc(winnerUid)
                .collection('inbox')
                .doc();
            batch.set(inboxRef, {
                type: 'BREADLOOP_WIN',
                window_id: windowId,
                // name/serial/amount_won/price/drum_hash are what the Wallet receipt card reads
                name: 'BREADLOOP SEALED ROOM',
                serial: windowId,
                amount_won: prizeCoins,
                price: 0,
                prize_coins: prizeCoins,
                pot_coins: potCoins,
                vault_coins: vaultCoins,
                platform_coins: platformCoins,
                winning_ticket_hash: winningTicketHash,
                drum_hash: drumHash,
                seat_count: eligibleSeats.length,
                created_at: admin.firestore.FieldValue.serverTimestamp(),
                read: false
            });
            // Write winner announcement to world_wall as Gembot (Crypto-hashes only under privacy standards)
            const wallRef = (0, gembotAnnounce_1.gembotPostRef)(db);
            batch.set(wallRef, {
                author: 'Gembot',
                uid: 'GEMBOT',
                type: 'BREADLOOP_WIN',
                room: 'breadloop',
                // content = the announcement text (read by ThreadEngine; posts carry no 'message')
                ...(0, gembotAnnounce_1.gembotPostFields)([
                    '[ BREADLOOP SEALED ROOM CLOSED ]',
                    `WINDOW: ${windowId}`,
                    `SEATS: ${eligibleSeats.length}`,
                    `POT: ${potCoins} COINS`,
                    `JACKPOT (75%): ${prizeCoins} COINS`,
                    `VAULT (15%): ${vaultCoins} COINS`,
                    `PLATFORM (10%): ${platformCoins} COINS`,
                    `WINNING TICKET: ${winningTicketHash}`,
                    `DRUM HASH: ${drumHash}`
                ].join(' | ')),
                winning_ticket_hash: winningTicketHash,
                drum_hash: drumHash,
                prize_coins: prizeCoins,
                seat_count: eligibleSeats.length,
                window_id: windowId,
                created_at: admin.firestore.FieldValue.serverTimestamp()
            });
        });
    }
    return;
});
//# sourceMappingURL=breadloopClose.js.map