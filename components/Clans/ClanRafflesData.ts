import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from '@firebase/firestore';
import { db } from '../../logic/firebase';
import { MirroredPool } from './constants';

/**
 * useClanRaffles
 * Purpose: Live Firestore replacement for the old CLAN_MIRRORED_POOLS static
 * mock array. Queries clan_raffles for this alliance's currently ACTIVE drums,
 * mirroring the same doc->card field mapping already proven in the public
 * raffle listener (components/Raffles.tsx). "owned" is left at 0 here — the
 * public listener does the same on its list view; per-user ticket counts are
 * tracked separately via each raffle's tickets subcollection, not on the list.
 */
export function useClanRaffles(clanId: string | undefined): MirroredPool[] {
  const [raffles, setRaffles] = useState<MirroredPool[]>([]);

  useEffect(() => {
    if (!clanId) {
      setRaffles([]);
      return;
    }

    const q = query(
      collection(db, 'clan_raffles'),
      where('clan_id', '==', clanId),
      where('status', '==', 'ACTIVE')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const live: MirroredPool[] = snapshot.docs.map((docSnap) => {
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
          tier: d.type === 'ROYALTY_ALLIANCE_DRUM' ? 'GOLD'
              : d.type === 'MEGA_21' ? 'RED'
              : d.type === 'WEEKLY' ? 'WHITE'
              : 'ORANGE',
          owned: 0,
          isRoyalty: d.isRoyalty === true,
          // seedClanRaffle always writes mirror_type equal to type, so this is
          // just the same value under the field name RosterOverlay-adjacent
          // filtering code expects.
          mirror_type: d.mirror_type || d.type,
          is_alliance_exclusive: true
        };
      });
      setRaffles(live);
    });

    return () => unsubscribe();
  }, [clanId]);

  return raffles;
}

// Filter tab metadata — ids now match seedClanRaffle's actual validTypes enum
// (COMMON_ALLIANCE_DRUM, ROYALTY_ALLIANCE_DRUM, CAPPED, DAILY, WEEKLY, MEGA_21).
// The old ids here (RAPID_DRUM, DAILY_UNCAPPED, WEEKLY_DRUM, MEGA_DRUM) never
// matched any value the backend could actually produce, so those filters would
// have silently shown zero results against real data.
export const CLAN_RAFFLE_FILTERS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'COMMON_ALLIANCE_DRUM', label: 'COMMONER' },
  { id: 'ROYALTY_ALLIANCE_DRUM', label: 'ROYALTY' },
  { id: 'CAPPED', label: '100 TICKET CAPPED' },
  { id: 'DAILY', label: 'DAILY' },
  { id: 'WEEKLY', label: '7 DAY WEEKLY' },
  { id: 'MEGA_21', label: '21 DAY MEGA' }
];
