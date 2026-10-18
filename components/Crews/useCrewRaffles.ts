import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { MirroredPool } from '../Clans/constants';

/**
 * useCrewRaffles
 * Live ACTIVE monthly drums for one crew. The crew_id filter is required:
 * rules only allow reading crew_raffles docs whose crew_id matches the reader's.
 */
export function useCrewRaffles(crewId: string | undefined | null): MirroredPool[] {
  const [raffles, setRaffles] = useState<MirroredPool[]>([]);

  useEffect(() => {
    if (!crewId) {
      setRaffles([]);
      return;
    }
    const q = query(collection(db, 'crew_raffles'), where('crew_id', '==', crewId), where('status', '==', 'ACTIVE'));
    const unsub = onSnapshot(q, (snapshot) => {
      setRaffles(snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: d.name,
          price: d.price,
          pool: d.pool,
          tickets: d.ticketCount || d.ticket_count || 0,
          members: d.memberCount || 1,
          expiry: d.expiry,
          type: d.type,
          tier: 'GOLD',
          owned: 0,
          isRoyalty: false,
          mirror_type: d.type,
          is_alliance_exclusive: true
        };
      }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'crew_raffles'));
    return () => unsub();
  }, [crewId]);

  return raffles;
}
