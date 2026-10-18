"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RAFFLE_HOLD_MS = void 0;
exports.holdRaffleWin = holdRaffleWin;
const firestore_1 = require("firebase-admin/firestore");
// "You win today, you get it tomorrow": raffle jackpots are already-settled
// coins, held 24h so a cheating or race-condition draw can be caught before
// the coins are spendable. settleArrears releases them, at 1.00x and with no power.
exports.RAFFLE_HOLD_MS = 24 * 60 * 60 * 1000;
function holdRaffleWin(batch, userRef, prizeCoins, message, raffleId) {
    batch.update(userRef, { pending_winnings: firestore_1.FieldValue.increment(prizeCoins) });
    batch.set(userRef.collection('transactions').doc(`RAFFLE_WIN_${raffleId}`), {
        timestamp: firestore_1.FieldValue.serverTimestamp(),
        type: 'RAFFLE_WIN',
        delta: prizeCoins,
        message: `${message} — released to your wallet in 24 hours`,
        ledger_impact: 'PENDING',
        release_at: Date.now() + exports.RAFFLE_HOLD_MS,
        raffle_id: raffleId,
        settled: false
    });
}
//# sourceMappingURL=raffleWinHold.js.map