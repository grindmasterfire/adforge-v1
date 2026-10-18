import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  limit, 
  onSnapshot 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

export interface Tier1Recruit {
  uid: string;
  alias: string;
  production: number; // cashout progress toward the 5,000 bounty line (bounty_progress)
  secured: boolean;   // mapped from bounty_claimed
}

export interface NetworkRecruit {
  tier: number;
  alias: string;
  points: number;
  coins: number;      // the recruit's banked Power
}

/**
 * @@docblock
 * useReferralRoster — React Custom Hook
 * Purpose: Retrieves real-time Tier 1 and Tier 2 referral lists from Firestore.
 * Maps raw user records to client-side presentation layouts safely.
 *
 * Checks if the caller uid is defined, subscribes to Tier 1 referrals,
 * and uses their unique IDs to query Tier 2 referrals.
 *
 * @param {string | undefined} uid - The database user ID of the current observer acolyte.
 */
export function useReferralRoster(uid: string | undefined) {
  const [tier1Recruits, setTier1Recruits] = useState<Tier1Recruit[]>([]);
  const [networkRecruits, setNetworkRecruits] = useState<NetworkRecruit[]>([]);
  const [tier3Count, setTier3Count] = useState<number>(0);
  const [tier4Count, setTier4Count] = useState<number>(0);
  const [tier2Uids, setTier2Uids] = useState<string[]>([]);
  const [tier3Uids, setTier3Uids] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // 1. Subscribe to Tier 1 Recruits in real time
  useEffect(() => {
    if (!uid) {
      setTier1Recruits([]);
      setNetworkRecruits([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const usersRef = collection(db, 'public_profiles');
    const q1 = query(
      usersRef, 
      where('referred_by', '==', uid), 
      limit(20)
    );

    // Attach active onSnapshot listener
    const unsubscribe1 = onSnapshot(
      q1,
      (snapshot) => {
        const recruits: Tier1Recruit[] = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            uid: doc.id,
            alias: data.alias || `ACOLYTE_0x${doc.id.substring(0, 4).toUpperCase()}`,
            production: data.bounty_claimed ? 5000 : (data.bounty_progress || 0),
            secured: !!data.bounty_claimed
          };
        });

        setTier1Recruits(recruits);
        
        // If there are no Tier 1 recruits, we know there are no Tier 2 recruits
        if (recruits.length === 0) {
          setNetworkRecruits([]);
          setLoading(false);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users_referred_by_${uid}`);
        setLoading(false);
      }
    );

    return () => unsubscribe1();
  }, [uid]);

  // 2. Subscribe to Tier 2 Recruits (using Tier 1 UIDs as referred_by anchors)
  useEffect(() => {
    if (!uid || tier1Recruits.length === 0) {
      setNetworkRecruits([]);
      return;
    }

    const t1Uids = tier1Recruits.map(r => r.uid);
    const usersRef = collection(db, 'public_profiles');
    
    // Firestore IN query requires a non-empty array with max 30 elements
    const q2 = query(
      usersRef,
      where('referred_by', 'in', t1Uids.slice(0, 10)), // safe slice limit for IN query
      limit(20)
    );

    const unsubscribe2 = onSnapshot(
      q2,
      (snapshot) => {
        const recruits: NetworkRecruit[] = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            tier: 2,
            alias: data.alias || `ACOLYTE_0x${doc.id.substring(0, 4).toUpperCase()}`,
            points: 5, // Tier 2 credit, same table as registerReferral (referral.ts)
            coins: data.power || 0 // the recruit's banked Power
          };
        });

        setNetworkRecruits(recruits);
        setTier2Uids(snapshot.docs.map(d => d.id));
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'users_referred_by_tier1_in');
        setLoading(false);
      }
    );

    return () => unsubscribe2();
  }, [uid, tier1Recruits]);

  // 3. Subscribe to Tier 3 count (referred_by IN tier2Uids) — count only, no aliases
  useEffect(() => {
    if (!uid || tier2Uids.length === 0) { setTier3Count(0); setTier3Uids([]); return; }
    const q3 = query(collection(db, 'public_profiles'), where('referred_by', 'in', tier2Uids.slice(0, 10)), limit(100));
    const unsub3 = onSnapshot(q3, (snap) => {
      setTier3Count(snap.docs.length);
      setTier3Uids(snap.docs.map(d => d.id));
    }, (error) => { handleFirestoreError(error, OperationType.GET, 'tier3_count'); });
    return () => unsub3();
  }, [uid, tier2Uids]);

  // 4. Subscribe to Tier 4 count (referred_by IN tier3Uids) — count only, no aliases
  useEffect(() => {
    if (!uid || tier3Uids.length === 0) { setTier4Count(0); return; }
    const q4 = query(collection(db, 'public_profiles'), where('referred_by', 'in', tier3Uids.slice(0, 10)), limit(100));
    const unsub4 = onSnapshot(q4, (snap) => {
      setTier4Count(snap.docs.length);
    }, (error) => { handleFirestoreError(error, OperationType.GET, 'tier4_count'); });
    return () => unsub4();
  }, [uid, tier3Uids]);

  return {
    tier1Recruits,
    networkRecruits,
    tier3Count,
    tier4Count,
    loading
  };
}
