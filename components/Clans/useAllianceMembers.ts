import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { getRoleWeight } from '../../logic/physics';
import { ClanMember } from './constants';

/**
 * useAllianceMembers
 * Purpose: Live roster for the Clan Bridge RosterOverlay. Replaces the old
 * generateAllianceMembers() mock (450 synthetic AC_xxx rows). Mirrors the
 * users-by-clan_id listener and field mapping in ClanMembers.tsx.
 */
export function useAllianceMembers(clanId: string | undefined): ClanMember[] {
  const [members, setMembers] = useState<ClanMember[]>([]);

  useEffect(() => {
    if (!clanId) {
      setMembers([]);
      return;
    }

    const q = query(collection(db, 'public_profiles'), where('clan_id', '==', clanId));
    const unsub = onSnapshot(q, (snapshot) => {
      setMembers(snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        const role = data.role || 'Acolyte';
        return {
          uid: docSnap.id,
          alias: data.alias || `ACOLYTE_${docSnap.id.slice(0, 5)}`,
          role,
          clan_role: data.clan_role || 'Member',
          // Missing weight falls back to the role's canonical weight, same as ClanMembers
          weight: typeof data.weight === 'number' ? data.weight : getRoleWeight(role),
          power: typeof data.power === 'number' ? data.power : 0,
          hill_score: typeof data.hill_score === 'number' ? data.hill_score : 0,
          crew_name: data.crew_name || '',
          is_council: data.is_council === true,
          isKnight: data.isKnight === true
        };
      }));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'public_profiles');
    });

    return () => unsub();
  }, [clanId]);

  return members;
}
