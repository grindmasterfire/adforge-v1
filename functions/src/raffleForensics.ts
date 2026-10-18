export interface ForensicDataset {
  total_tickets: number;
  unique_participants: number;
  winner_ticket_count: number;
  winner_odds: number;
  winner_entry_order: number;
  drum_duration_ms: number;
  drum_type: 'PUBLIC' | 'CLAN' | 'CREW';
  cap: number | null;
  fill_rate: number | null;
  seeder_uid: string | null;
  ticket_distribution: Record<string, number>;
}

export function computeForensicDataset(
  ticketsSnap: FirebaseFirestore.QuerySnapshot,
  winnerUid: string,
  raffleData: any,
  drumType: 'PUBLIC' | 'CLAN' | 'CREW'
): ForensicDataset {
  const totalTickets = ticketsSnap.size;
  const participantMap = new Map<string, number>();
  let winnerTicketCount = 0;
  let winnerEntryOrder = 0;

  ticketsSnap.docs.forEach((doc, index) => {
    const data = doc.data();
    const uid = data.uid;
    participantMap.set(uid, (participantMap.get(uid) || 0) + 1);
    if (uid === winnerUid && winnerEntryOrder === 0) {
      winnerEntryOrder = index + 1;
      winnerTicketCount = participantMap.get(uid) || 0;
    }
  });

  const uniqueParticipants = participantMap.size;
  const winnerOdds = totalTickets > 0 ? winnerTicketCount / totalTickets : 0;
  const drumDurationMs = raffleData.end_time - raffleData.created_at;
  const cap = raffleData.cap || null;
  const fillRate = cap ? totalTickets / cap : null;
  const seederUid = raffleData.seeder_uid || raffleData.founder_uid || null;

  const ticketDistribution: Record<string, number> = { '1': 0, '2-5': 0, '6-10': 0, '11-50': 0, '51+': 0 };
  participantMap.forEach((count) => {
    if (count === 1) ticketDistribution['1']++;
    else if (count >= 2 && count <= 5) ticketDistribution['2-5']++;
    else if (count >= 6 && count <= 10) ticketDistribution['6-10']++;
    else if (count >= 11 && count <= 50) ticketDistribution['11-50']++;
    else if (count >= 51) ticketDistribution['51+']++;
  });

  return {
    total_tickets: totalTickets,
    unique_participants: uniqueParticipants,
    winner_ticket_count: winnerTicketCount,
    winner_odds: winnerOdds,
    winner_entry_order: winnerEntryOrder,
    drum_duration_ms: drumDurationMs,
    drum_type: drumType,
    cap: cap,
    fill_rate: fillRate,
    seeder_uid: seederUid,
    ticket_distribution: ticketDistribution
  };
}
