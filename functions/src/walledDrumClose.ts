import * as admin from 'firebase-admin';
import { gembotPostRef, gembotPostFields } from './gembotAnnounce';
import { drawWinnerRef, drawWinnerRecord } from './drawWinner';
import { voidZeroEntrantDrum, handleUnclaimedWinner, drawWinnerAndComputeShares } from './raffleCloseEdgeCases';
import { computeForensicDataset } from './raffleForensics';
import { holdRaffleWin } from './raffleWinHold';

export interface WalledDrumScope {
  collection: 'clan_raffles' | 'crew_raffles';
  history: 'clan_raffle_history' | 'crew_raffle_history';
  scopeField: 'clan_id' | 'crew_id';
  drumType: 'CLAN' | 'CREW';
  label: string; // "alliance" / "crew" — used in ledger + wall copy
}

/**
 * closeWalledDrums
 * Draws every expired ACTIVE drum in a walled collection (clan or crew) with
 * the same 75/15/10 split as public drums. Called by closeRaffle each minute.
 */
export async function closeWalledDrums(db: admin.firestore.Firestore, nowMs: number, scope: WalledDrumScope): Promise<void> {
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
      await voidZeroEntrantDrum(db, raffleRef, raffleData);
      continue;
    }

    // CLOSING marks a payout in progress so the crash sweep can find it
    await raffleRef.update({ status: 'CLOSING', closing_started_at: Date.now() });

    const potCoins = Math.floor(raffleData.pool || raffleData.pot || 0);
    const { winnerUid, winningTicketSerial, prizeCoins, vaultCoins, platformCoins, drumHash } =
      drawWinnerAndComputeShares(ticketsSnap, potCoins);
    const forensics = computeForensicDataset(ticketsSnap, winnerUid, raffleData, scope.drumType);

    const winnerUserRef = db.collection('users').doc(winnerUid);
    const winnerSnap = await winnerUserRef.get();
    if (!winnerSnap.exists) {
      await handleUnclaimedWinner(db, raffleRef, winnerUid, prizeCoins, drumHash, winningTicketSerial);
      continue;
    }

    const batch = db.batch();
    // Jackpot is held 24h before it reaches the wallet (raffleWinHold.ts)
    holdRaffleWin(batch, winnerUserRef, prizeCoins, `RAFFLE_WIN: Claimed 75% jackpot from ${scope.label} raffle drum "${raffleData.name || raffleId}"`, raffleId);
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
    batch.set(drawWinnerRef(db, scope.collection, raffleId), drawWinnerRecord(scope.collection, raffleId, winnerUid));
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
    batch.set(gembotPostRef(db), {
      author: 'Gembot',
      uid: 'GEMBOT',
      type: 'RAFFLE_WIN',
      room: 'raffle',
      // content = the announcement text (read by ThreadEngine; posts carry no 'message')
      ...gembotPostFields(`[ GEMBOT SENTINEL ] ${scope.label.toUpperCase()} TICKET ${winningTicketSerial} HAS CLAIMED THE DRUM. DRUM HASH: ${drumHash}.`),
      winning_ticket_hash: winningTicketSerial,
      drum_hash: drumHash,
      created_at: Date.now(),
      ...forensics
    });
    await batch.commit();
  }
}
