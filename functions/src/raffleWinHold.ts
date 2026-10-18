import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// "You win today, you get it tomorrow": raffle jackpots are already-settled
// coins, held 24h so a cheating or race-condition draw can be caught before
// the coins are spendable. settleArrears releases them, at 1.00x and with no power.
export const RAFFLE_HOLD_MS = 24 * 60 * 60 * 1000;

export function holdRaffleWin(
  batch: admin.firestore.WriteBatch,
  userRef: admin.firestore.DocumentReference,
  prizeCoins: number,
  message: string,
  raffleId: string
): void {
  batch.update(userRef, { pending_winnings: FieldValue.increment(prizeCoins) });
  batch.set(userRef.collection('transactions').doc(`RAFFLE_WIN_${raffleId}`), {
    timestamp: FieldValue.serverTimestamp(),
    type: 'RAFFLE_WIN',
    delta: prizeCoins,
    message: `${message} — released to your wallet in 24 hours`,
    ledger_impact: 'PENDING',
    release_at: Date.now() + RAFFLE_HOLD_MS,
    raffle_id: raffleId,
    settled: false
  });
}
