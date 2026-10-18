import * as admin from 'firebase-admin';
import { gembotPostRef, gembotPostFields } from './gembotAnnounce';
import * as crypto from 'crypto';

const STALE_CLOSING_THRESHOLD_MS = 10 * 60 * 1000; // 10 minutes

export interface DrawResult {
  winnerUid: string;
  winningTicketSerial: string;
  prizeCoins: number;
  vaultCoins: number;
  platformCoins: number;
  drumHash: string;
}

/**
 * drawWinnerAndComputeShares
 * Pure draw + 75/15/10 split computation — shared between the raffles and clan_raffles
 * loops in raffleClose.ts, which were duplicating this exact logic twice.
 */
export function drawWinnerAndComputeShares(
  ticketsSnap: admin.firestore.QuerySnapshot,
  potCoins: number
): DrawResult {
  const ticketsCount = ticketsSnap.docs.length;
  const winnerIndex = crypto.randomInt(0, ticketsCount);
  const winningTicketData = ticketsSnap.docs[winnerIndex].data();
  const winnerUid = winningTicketData.uid;
  const winningTicketSerial = winningTicketData.serial;

  // Winner's share rounds UP so tiny (1-coin "dust") pots still pay the winner;
  // vault floors and platform takes the remainder, so the three always sum to pot.
  const prizeCoins = Math.min(potCoins, Math.ceil(potCoins * 0.75));
  const vaultCoins = Math.floor(potCoins * 0.15);
  const platformCoins = potCoins - prizeCoins - vaultCoins;

  const ticketSerials = ticketsSnap.docs.map((t: any) => t.data().serial || '').filter(Boolean);
  const concatenatedSerials = ticketSerials.join('');
  const drumHash = crypto.createHash('sha256').update(concatenatedSerials).digest('hex').toUpperCase();

  return { winnerUid, winningTicketSerial, prizeCoins, vaultCoins, platformCoins, drumHash };
}

/**
 * voidZeroEntrantDrum
 * Canon: a drum that expires with zero tickets never ran a drawing — the seeder's
 * stake is returned rather than absorbed.
 */
export async function voidZeroEntrantDrum(
  db: admin.firestore.Firestore,
  raffleRef: admin.firestore.DocumentReference,
  raffleData: admin.firestore.DocumentData
): Promise<void> {
  const seederUid = raffleData.seeder_uid;
  const potCoins = Math.floor(raffleData.pool || raffleData.pot || 0);

  if (!seederUid) {
    await raffleRef.update({
      status: 'VOIDED',
      closed_at: Date.now(),
      system_note: 'VOIDED: Zero tickets registered, no seeder on record for refund.'
    });
    return;
  }

  await db.runTransaction(async (txn) => {
    const seederRef = db.collection('users').doc(seederUid);
    txn.update(seederRef, {
      wallet_balance: admin.firestore.FieldValue.increment(potCoins)
    });

    const notifRef = seederRef.collection('notifications').doc();
    txn.set(notifRef, {
      type: 'RAFFLE_VOID',
      message: `Your raffle drum "${raffleData.name || raffleRef.id}" expired with no entrants. Your ${potCoins}-coin stake has been returned.`,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      read: false
    });

    txn.update(raffleRef, {
      status: 'VOIDED',
      closed_at: Date.now(),
      system_note: 'VOIDED: Zero tickets registered. Seed stake refunded.'
    });
  });
}

/**
 * sweepStaleClosingDrums
 * Canon: a drum stuck in CLOSING for 10+ minutes means a prior run started paying out
 * but crashed mid-write. Flag for operator review — never auto-resume a financial
 * operation from here, since we can't know how much of the payout already landed.
 */
export async function sweepStaleClosingDrums(
  db: admin.firestore.Firestore,
  collectionName: string
): Promise<void> {
  const staleThreshold = Date.now() - STALE_CLOSING_THRESHOLD_MS;

  const staleDrums = await db
    .collection(collectionName)
    .where('status', '==', 'CLOSING')
    .where('closing_started_at', '<=', staleThreshold)
    .get();

  for (const drumDoc of staleDrums.docs) {
    const drumData = drumDoc.data();
    console.warn(JSON.stringify({
      alert: 'RAFFLE_STUCK_IN_CLOSING',
      raffleId: drumDoc.id,
      collection: collectionName,
      closing_started_at: drumData.closing_started_at,
      stuck_for_ms: Date.now() - (drumData.closing_started_at || 0),
      last_known_status: drumData.status
    }));

    await drumDoc.ref.update({ status: 'RECOVERY_NEEDED' });
  }
}

/**
 * handleUnclaimedWinner
 * Canon: the draw result stands even if the winner's account no longer exists — no
 * re-roll. The jackpot absorbs into the 15% retained vault per the existing 75/15/10
 * waterfall, since it can't be delivered.
 */
export async function handleUnclaimedWinner(
  db: admin.firestore.Firestore,
  raffleRef: admin.firestore.DocumentReference,
  winnerUid: string,
  prizeCoins: number,
  drumHash: string,
  winningTicketSerial: string
): Promise<void> {
  console.warn(JSON.stringify({
    alert: 'RAFFLE_WINNER_UID_MISSING',
    raffleId: raffleRef.id,
    winnerUid,
    prizeCoins,
    drumHash
  }));

  const batch = db.batch();

  batch.set(db.collection('config').doc('platform'), {
    vault_balance: admin.firestore.FieldValue.increment(prizeCoins)
  }, { merge: true });

  batch.update(raffleRef, {
    status: 'SETTLED_UNCLAIMED',
    closed_at: Date.now()
  });

  const wallMsgRef = gembotPostRef(db);
  batch.set(wallMsgRef, {
    author: 'Gembot',
    uid: 'GEMBOT',
    type: 'RAFFLE_UNCLAIMED',
    room: 'raffle',
    // content = the announcement text (read by ThreadEngine; posts carry no 'message')
    ...gembotPostFields(`[ GEMBOT SENTINEL ] TICKET ${winningTicketSerial} WON BUT THE WINNER RECORD NO LONGER EXISTS. JACKPOT ABSORBED TO VAULT. DRUM HASH: ${drumHash}.`),
    winning_ticket_hash: winningTicketSerial,
    drum_hash: drumHash,
    created_at: Date.now()
  });

  await batch.commit();
}
