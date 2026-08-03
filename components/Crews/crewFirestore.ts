import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  limit, 
  onSnapshot, 
  getDocs 
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../../logic/firebase';
import { ScoredMember, calculateThePyramid } from './VanguardCarousel';
import { CrewSignal } from '../../types';
import { RegistryCrew } from './constants';

/**
 * Real-time custom React hook for holding, caching, and managing Firestore
 * state relating to active Crews, signals, and associated member rosters.
 * Implements strict type mappings and secure error routing handlers.
 *
 * @param {string | null} crewId - The unique active crew ID of the current observer.
 */
export function useCrewRealtimeData(crewId: string | null) {
  // Local state hook registers
  const [membersList, setMembersList] = useState<ScoredMember[]>([]);
  const [signalsList, setSignalsList] = useState<CrewSignal[]>([]);
  const [registryCrews, setRegistryCrews] = useState<RegistryCrew[]>([]);
  const [isLoadingRegistry, setIsLoadingRegistry] = useState<boolean>(true);

  // 1. One-time fetch of Active Crews (Registry catalog) on mount
  useEffect(() => {
    let isMod = true;
    
    // Asynchronous loader definition
    const fetchActiveCrews = async () => {
      setIsLoadingRegistry(true);
      try {
        const crewsRef = collection(db, 'crews');
        const q = query(crewsRef, where('status', '==', 'ACTIVE'));
        const qsSnapshot = await getDocs(q);
        
        if (!isMod) return;

        // Map Firestore documents to custom RegistryCrew format
        const mappedCrews: RegistryCrew[] = qsSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            name: data.name || '',
            founder_id: data.founder_id || '',
            handshake_status: data.handshake_status || 'NULL',
            pending_recipient_id: data.pending_recipient_id || null,
            expiry: data.expiry || null,
            status: data.status || 'ACTIVE',
            members_count: data.members_count || 0,
            total_power: data.total_power || 0,
            kings_count: data.kings_count || 0,
            multiplier: data.multiplier || 1,
            manifesto: data.manifesto || '',
            emblem: data.emblem || undefined,
            clan_id: data.clan_id || null,
            clan_name: data.clan_name || undefined
          };
        });

        setRegistryCrews(mappedCrews);
        console.log("DIAG_REGISTRY_CREWS:", mappedCrews.length, JSON.stringify(mappedCrews));
      } catch (err) {
        // Forward firestore errors securely through the system logger
        handleFirestoreError(err, OperationType.GET, 'crews');
      } finally {
        if (isMod) {
          setIsLoadingRegistry(false);
        }
      }
    };

    fetchActiveCrews();

    return () => {
      isMod = false;
    };
  }, []);

  // 2. Continuous real-time subscription for matching active crew members
  useEffect(() => {
    if (!crewId) {
      setMembersList([]);
      return;
    }

    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('crew_id', '==', crewId));

    // Listen sequentially for database modifications
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        console.log("DIAG_MEMBERS_SNAPSHOT: crewId =", crewId);
        console.log("DIAG_MEMBERS_SNAPSHOT: auth.currentUser =", auth.currentUser ? { uid: auth.currentUser.uid, isAnonymous: auth.currentUser.isAnonymous } : null);
        console.log("DIAG_MEMBERS_SNAPSHOT: snapshot.docs.length =", snapshot.docs.length);
        snapshot.docs.forEach(doc => {
          console.log("DIAG_MEMBERS_SNAPSHOT: Doc UID =", doc.id, "alias =", doc.data().alias, "crew_id =", doc.data().crew_id);
        });

        const rawMembers = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            uid: doc.id,
            alias: data.alias || 'Anonymous',
            role: data.role || 'Acolyte',
            power: data.power || 0,
            sum_stakes: data.sum_stakes || 0,
            production_24h: data.production_24h || 0,
            inactiveDays: 0, // Not stored - safe layout fallback
            isBooted: !!data.isBooted,
            isMuted: !!data.isMuted,
            isBannerman: !!data.isBannerman,
            isKnight: !!data.isKnight,
            summons_expiry: data.summons_expiry || undefined,
            is_council: !!data.is_council
          };
        });

        if (rawMembers.length > 0) {
          // Delegate to mathematical pyramid distribution algorithms
          const scored = calculateThePyramid(rawMembers);
          setMembersList(scored);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `users_crew_${crewId}`);
      }
    );

    return () => unsubscribe();
  }, [crewId]);

  // 3. Continuous real-time subscription to internal tactical signals
  useEffect(() => {
    if (!crewId) {
      setSignalsList([]);
      return;
    }

    const signalsRef = collection(db, 'crews', crewId, 'signals');
    const q = query(signalsRef, orderBy('timestamp', 'desc'), limit(50));

    // Listen to real-time events for internal signal boards
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const mappedSignals: CrewSignal[] = snapshot.docs.map(doc => {
          const data = doc.data();
          const timeVal = data.timestamp?.toMillis 
            ? data.timestamp.toMillis() 
            : (typeof data.timestamp === 'number' ? data.timestamp : Date.now());

          return {
            id: doc.id,
            author: data.author || 'Anonymous',
            uid: data.uid || '',
            content: data.content || '',
            timestamp: timeVal,
            isPrivate: !!data.isPrivate,
            isEnclave: !!data.isEnclave
          };
        });

        if (mappedSignals.length > 0) {
          setSignalsList(mappedSignals);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `crews/${crewId}/signals`);
      }
    );

    return () => unsubscribe();
  }, [crewId]);

  return {
    membersList,
    signalsList,
    registryCrews,
    isLoadingRegistry
  };
}
