import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

export interface DeedOffer { to: string; from: string; status: 'OFFERED' | 'ACCEPTED'; at: number }
export interface ClanKing { uid: string; crewId: string; crewName: string }
export interface ClanSovereigntyState {
  founderUid: string;
  deedOffer: DeedOffer | null;
  votes: Record<string, boolean>;
  integrityWarningAt: number | null;
  createdAtMs: number | null;
  kings: ClanKing[];
}

const EMPTY: ClanSovereigntyState = { founderUid: '', deedOffer: null, votes: {}, integrityWarningAt: null, createdAtMs: null, kings: [] };

/**
 * useClanSovereignty
 * Live, server-written sovereignty state for one clan: deed holder and open
 * handshake, dissolution ballot, integrity clock, and the docked Kings (crew
 * Founders). Every action on it goes through a Cloud Function.
 */
export function useClanSovereignty(clanId: string | undefined): ClanSovereigntyState {
  const [state, setState] = useState<ClanSovereigntyState>(EMPTY);

  useEffect(() => {
    if (!clanId) return;
    const unsubClan = onSnapshot(doc(db, 'clans', clanId), (snap) => {
      const d = snap.data() || {};
      setState(prev => ({
        ...prev,
        founderUid: d.founder_uid || '',
        deedOffer: d.deed_offer || null,
        votes: d.dissolution_votes || {},
        integrityWarningAt: typeof d.integrity_warning_at === 'number' ? d.integrity_warning_at : null,
        createdAtMs: d.created_at?.toMillis ? d.created_at.toMillis() : null
      }));
    }, (err) => handleFirestoreError(err, OperationType.GET, `clans/${clanId}`));
    const unsubCrews = onSnapshot(query(collection(db, 'crews'), where('clan_id', '==', clanId)), (snap) => {
      setState(prev => ({
        ...prev,
        kings: snap.docs.map(c => ({ uid: c.data().founder_id || '', crewId: c.id, crewName: c.data().name || c.id })).filter(k => k.uid)
      }));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'crews'));
    return () => { unsubClan(); unsubCrews(); };
  }, [clanId]);

  return state;
}
