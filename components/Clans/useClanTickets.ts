import { useEffect, useState } from 'react';
import { collectionGroup, query, where, limit, onSnapshot, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

export interface AllianceTicket {
  drumName: string;
  ticketId: string;
  status: 'ACTIVE' | 'WIN' | 'LOSS';
}

/**
 * useClanTickets
 * The member's own clan-drum tickets. Tickets are buyer-only in firestore.rules,
 * so a collectionGroup query on uid is the only way to list them; parent drums
 * give the name and, once closed, whether this serial was the winning one.
 */
export function useClanTickets(uid: string | undefined): AllianceTicket[] {
  const [tickets, setTickets] = useState<AllianceTicket[]>([]);

  useEffect(() => {
    if (!uid) { setTickets([]); return; }
    let active = true;
    const q = query(collectionGroup(db, 'tickets'), where('uid', '==', uid), limit(300));
    const unsub = onSnapshot(q, async (snap) => {
      // Only tickets under clan_raffles/{drum}/tickets
      const clanDocs = snap.docs.filter(d => d.ref.parent.parent?.parent.id === 'clan_raffles');
      const drums = new Map<string, any>();
      await Promise.all([...new Set(clanDocs.map(d => d.ref.parent.parent!.id))].map(async (id) => {
        const drumSnap = await getDoc(clanDocs.find(d => d.ref.parent.parent!.id === id)!.ref.parent.parent!);
        drums.set(id, drumSnap.data() || {});
      }));
      if (!active) return;
      setTickets(clanDocs.map(d => {
        const t = d.data();
        const drum = drums.get(d.ref.parent.parent!.id) || {};
        const closed = drum.status === 'CLOSED' || drum.status === 'SETTLED_UNCLAIMED';
        return {
          drumName: drum.name || 'ALLIANCE DRUM',
          ticketId: t.serial || d.id,
          status: !closed ? 'ACTIVE' : (drum.winning_ticket_hash === t.serial ? 'WIN' : 'LOSS')
        };
      }));
    }, (error) => handleFirestoreError(error, OperationType.GET, 'tickets'));
    return () => { active = false; unsub(); };
  }, [uid]);

  return tickets;
}
