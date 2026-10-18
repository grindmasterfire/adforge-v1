import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../logic/firebase';
import { TicketData } from './constants';

/**
 * useUserRaffleTickets
 * Subscribes to the caller's tickets across all currently-TURNING raffles, keeping the
 * per-raffle ticket listeners in sync as the active raffle set changes.
 */
export function useUserRaffleTickets(uid: string | undefined): TicketData[] {
  const [tickets, setTickets] = useState<TicketData[]>([]);

  useEffect(() => {
    if (!uid) return;
    const ticketMap = new Map<string, TicketData[]>();
    const unsubscribers: (() => void)[] = [];

    const raffleQuery = query(
      collection(db, 'raffles'),
      where('status', '==', 'TURNING')
    );

    const unsubRaffles = onSnapshot(raffleQuery, (raffleSnap) => {
      unsubscribers.forEach(u => u());
      unsubscribers.length = 0;

      const activeIds = new Set(raffleSnap.docs.map(d => d.id));
      for (const key of ticketMap.keys()) {
        if (!activeIds.has(key)) ticketMap.delete(key);
      }

      raffleSnap.docs.forEach((raffleDoc) => {
        const rData = raffleDoc.data();
        const isRoy = rData.type === 'PRIVATE_MONTHLY' || (typeof rData.type === 'string' && rData.type.toUpperCase().includes('ROYALTY'));
        const ticketQuery = query(
          collection(db, 'raffles', raffleDoc.id, 'tickets'),
          where('uid', '==', uid)
        );
        const unsubTicket = onSnapshot(ticketQuery, (ticketSnap) => {
          ticketMap.set(raffleDoc.id, ticketSnap.docs.map((tDoc) => {
            const t = tDoc.data();
            return {
              id: tDoc.id,
              drumId: raffleDoc.id,
              drumName: raffleDoc.data().name,
              serial: t.serial,
              status: t.status || 'ACTIVE',
              timestamp: t.timestamp?.toMillis?.() || Date.now(),
              isRoyalty: !!isRoy,
            };
          }));
          const liveTickets = Array.from(ticketMap.values()).flat();
          setTickets(liveTickets); // Unconditional — allows ACTIVE STAKES to clear when last ticket is consumed
        });
        unsubscribers.push(unsubTicket);
      });
    });

    return () => {
      unsubRaffles();
      unsubscribers.forEach(u => u());
    };
  }, [uid]);

  return tickets;
}
