import { useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, writeBatch, increment, serverTimestamp, collection, setDoc, getDoc, deleteDoc, Timestamp, updateDoc, arrayUnion, runTransaction } from '@firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { AcolyteData, CrewData } from '../../types';
import { gembotSentinel } from '../sentinel';

// Canon (Bug #50 Correction): Offload constants and helpers to socialUtils to respect the strict 250-line file limit
import { 
  RANK_WEIGHTS, DISCIPLINE_DURATION, maskFinancials, buildForgeTransaction,
  declineApplicationAction, initiateTransferAction, acceptTransferAction, cancelHandshakeAction, forgeNewCrewAction,
  applyToCrewAction, flagPostAction, blockUserAction, seeLessUserAction
} from './socialUtils';
import {
  forgeNewClanAction, applyToClanAction, voteOnClanApplicationAction
} from './clanUtils';
export { maskFinancials };

export const useSocial = (user: { uid: string } | null, acolyte: AcolyteData | null) => {
  const [crew, setCrew] = useState<CrewData | null>(null);

  useEffect(() => {
    if (acolyte?.crew_id) {
      return onSnapshot(doc(db, "crews", acolyte.crew_id), (s) => {
        s.exists() ? setCrew({ ...s.data() as CrewData, id: s.id }) : setCrew(null);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `crews/${acolyte.crew_id}`);
      });
    }
    setCrew(null);
  }, [acolyte?.crew_id]);

  /**
   * postSignal_V1.3 - LAX PII SOLDER
   * Authorization: 'PRIVATE' context allows Discord links/Financial tags for Enclave/Private signals.
   */
  const postSignal = useCallback(async (content: string, isPrivate: boolean, isEnclave: boolean) => {
    if (!user || !acolyte?.crew_id) return;
    const context = (isPrivate || isEnclave) ? 'PRIVATE' : 'PUBLIC';
    const sentinel = gembotSentinel(content, context);
    try {
      await setDoc(doc(collection(db, "crews", acolyte.crew_id, "signals")), { 
        author: acolyte.alias, 
        uid: user.uid, 
        content: sentinel.filtered, 
        timestamp: serverTimestamp(), 
        isPrivate, 
        isEnclave 
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `crews/${acolyte.crew_id}/signals`);
    }
  }, [user, acolyte]);

  const forgeNewCrew = useCallback(async (name: string) => {
    if (!user || !acolyte) return;
    await forgeNewCrewAction(user, acolyte, name);
  }, [user, acolyte]);

  const forgeNewClan = useCallback(async (name: string): Promise<string | undefined> => {
    if (!user || !acolyte) return;
    return await forgeNewClanAction(user, acolyte, name);
  }, [user, acolyte]);

  const matrixAction = useCallback(async (targetUid: string, act: string, pld?: any) => {
    if (!user || !acolyte) return;
    try {
      if (act === 'FLAG_POST') {
        // Canon Check (Weighted Justice System, God Prompt 12): Delegate FLAG_POST execution to the atomic transactional helper
        const { postId, boardId } = pld || {};
        if (!postId || !boardId) {
          throw new Error("FLAG_POST: Missing required parameters (postId, boardId) in payload.");
        }
        await flagPostAction(user, acolyte, boardId, postId);
        return;
      }

      if (act === 'BLOCK_NODE') {
        // Signal Firewall, Shelf 02: Block user permanently
        await blockUserAction(user, targetUid);
        return;
      }

      if (act === 'MUTE_TEMPORARY') {
        // Signal Firewall, Shelf 02: Mute user temporarily for 7 days
        await seeLessUserAction(user, targetUid);
        return;
      }

      const tRef = doc(db, "users", targetUid), b = writeBatch(db), tSnap = await getDoc(tRef);
      
      if (act === 'BUMP_CALL') {
        try {
          await updateDoc(doc(db, "users", user.uid), { last_bump_at: Date.now() });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
        return;
      }

      if (!tSnap.exists()) return;
      const tD = tSnap.data();
      // Canon (Bug #50 Correction): Purged 'King' as it is a decommissioned legacy status
      const commissionedRoles = ['Mod', 'Admin', 'Founder'];
      
      if (act === 'MUTE_ROOM') b.update(tRef, { room_mute_expiry: Date.now() + DISCIPLINE_DURATION });
      else if (act === 'BOOT_ROOM') b.update(tRef, { room_boot_expiry: Date.now() + DISCIPLINE_DURATION });
      else if (act === 'SUMMONS') b.update(tRef, { summons_expiry: Date.now() + 3600000 });
      else if (act === 'MUTE') b.update(tRef, { isMuted: true });
      else if (act === 'UNMUTE') b.update(tRef, { isMuted: false });
      else if (act === 'STRIP_RANK') {
        // Canon (Bug #50): Stripping rank demotes user role and decrements modmin_count atomically if user was commissioned
        const wasCommissioned = commissionedRoles.includes(tD?.role || '');
        b.update(tRef, { role: 'Acolyte', isBannerman: false });
        if (wasCommissioned && acolyte.crew_id) {
          b.update(doc(db, "crews", acolyte.crew_id), { modmin_count: increment(-1) });
        }
      }
      else if (act === 'BOOT' || act === 'BAN') {
        b.update(tRef, { crew_id: null, role: 'Acolyte', isBooted: true, ...(act === 'BAN' ? { isBanned: true } : {}) });
        if (acolyte.crew_id) {
          // Canon (Bug #50): Decrement modmin_count atomically wherever a commissioned role is removed
          const wasCommissioned = commissionedRoles.includes(tD?.role || '');
          b.update(doc(db, "crews", acolyte.crew_id), { 
            members_count: increment(-1), 
            total_power: increment(-(tD?.power || 0)),
            power_log: arrayUnion({ power: -(tD?.power || 0), ts: Date.now() }),
            ...(wasCommissioned ? { modmin_count: increment(-1) } : {})
          });
        }
      } else if (act === 'RESTORE') b.update(tRef, { isBooted: false });
      else if ((act === 'BESTOW_RANK' || act === 'PROMOTE') && (acolyte.isArchitect || RANK_WEIGHTS[acolyte.role] >= 80)) {
        // Canon: Retrieve the rank string to assign
        const rankToBestow = pld?.newRole || pld?.rank;

        // Check for Sergeant promotion which requires EXACTLY Founder (or Architect)
        if (rankToBestow === 'Sergeant' && !acolyte.isArchitect && acolyte.role !== 'Founder') {
          throw new Error('UNAUTHORIZED — Only Founders or Architects can bestow the Sergeant rank.');
        }

        const isCommissioned = commissionedRoles.includes(rankToBestow);

        if (isCommissioned || rankToBestow === 'Sergeant') {
          if (isCommissioned) {
            // Canon (Bug #52): Universal Commissioned Ratio is
            // floor(members_count * 0.4).
            // Use crew.members_count from the crew document.
            // Server has final authority — this is a client-side
            // sanity check only.
            const memberCount = crew?.members_count || 0;
            const calculatedCeiling = Math.floor(memberCount * 0.4);
            const currentModminCount = crew?.modmin_count || 0;

            if (currentModminCount >= calculatedCeiling) {
              throw new Error(`QUOTA_REACHED — Commissioned ratio at capacity: ${currentModminCount}/${calculatedCeiling} (floor(${memberCount} * 0.4))`);
            }
          }

          // Rule (Bug #50): Commissioned promotions and Sergeant MUST route exclusively to the Cloud Function
          const { getFunctions, httpsCallable } = await import('firebase/functions');
          const functions = getFunctions();
          const bestowRankFn = httpsCallable(functions, 'bestowRank');
          await bestowRankFn({
            crewId: acolyte.crew_id,
            targetUid,
            newRole: rankToBestow
          });
          return; // Skip batch commit since it's fully handled on server
        } else {
          // Rule (Bug #50): Non-commissioned roles (Bannerman, Knight) continue through writeBatch path unchanged
          const isBannerman = rankToBestow === 'Bannerman';
          b.update(tRef, { role: rankToBestow, isBannerman });
          
          // Canon (Bug #50): Decrement modmin_count atomically if target was commissioned and gets set to a non-commissioned role
          const wasCommissioned = commissionedRoles.includes(tD?.role || '');
          if (wasCommissioned && acolyte.crew_id) {
            b.update(doc(db, "crews", acolyte.crew_id), { modmin_count: increment(-1) });
          }
        }
      }
      await b.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `matrix-action/${targetUid}/${act}`);
    }
  }, [user, acolyte]);

  return { 
    crew, postSignal, forgeNewCrew, forgeNewClan, matrixAction, 
    /**
     * applyToCrew
     * Purpose: Transmits an atomic application data packet containing applying user metadata and statement. 
     * Uses Firebase's secure auto-ID generation mechanism to ensure secure partition safety.
     * 
     * @param {string} cid - The target custom Crew unique identifier.
     * @param {string} stmt - The statement of interest statement provided by the applying acolyte.
     */
    applyToCrew: async (cid: string, stmt: string) => {
      await applyToCrewAction(user, acolyte, cid, stmt);
    },
    applyToClan: async (clanId: string, clanName: string, statement: string) => {
      await applyToClanAction(user, acolyte, clanId, clanName, statement);
    },
    voteOnClanApplication: async (clanId: string, applicationId: string, vote: boolean) => {
      await voteOnClanApplicationAction(user, acolyte, clanId, applicationId, vote);
    },
    acceptApplication: async (aid: string) => {
      if (!acolyte?.crew_id) return;
      try {
        const aRef = doc(db, "crews", acolyte.crew_id, "applications", aid), aD = (await getDoc(aRef)).data(), b = writeBatch(db);
        if (aD) { 
          b.update(doc(db, "users", aD.uid), { crew_id: acolyte.crew_id, role: 'Acolyte' }); 
          b.update(doc(db, "crews", acolyte.crew_id), { 
            members_count: increment(1), 
            total_power: increment(aD.power || 0),
            power_log: arrayUnion({ power: aD.power || 0, ts: Date.now() })
          }); 
          b.delete(aRef); 
          await b.commit(); 
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `crews/${acolyte.crew_id}/applications/${aid}-accept`);
      }
    },
    declineApplication: async (aid: string) => { if (acolyte?.crew_id) { await declineApplicationAction(acolyte.crew_id, aid); } },
    initiateTransfer: async (rid: string) => { if (acolyte?.crew_id) { await initiateTransferAction(acolyte.crew_id, rid); } },
    acceptTransfer: async () => { if (crew) { await acceptTransferAction(crew.id); } },
    sealDeed: async () => { if (!crew || !user) return; const b = writeBatch(db); b.update(doc(db, "crews", crew.id), { founder_id: crew.pending_recipient_id, handshake_status: 'NULL', pending_recipient_id: null }); b.update(doc(db, "users", user.uid), { role: 'Acolyte' }); b.update(doc(db, "users", crew.pending_recipient_id!), { role: 'Founder' }); try { await b.commit(); } catch (error) { handleFirestoreError(error, OperationType.WRITE, `crews/${crew.id}/seal`); } },
    cancelHandshake: async () => { if (acolyte?.crew_id) { await cancelHandshakeAction(acolyte.crew_id); } },
    leaveCrew: async () => { 
      if (!user || !acolyte?.crew_id) return; 
      const b = writeBatch(db); 
      b.update(doc(db, "users", user.uid), { crew_id: null, role: 'Acolyte' }); 
      
      // Canon (Bug #50 / Correction 1): Decrement modmin_count atomically if leaving user was commissioned (purged 'King')
      const wasCommissioned = ['Mod', 'Admin', 'Founder'].includes(acolyte.role || '');
      b.update(doc(db, "crews", acolyte.crew_id), { 
        members_count: increment(-1), 
        total_power: increment(-acolyte.power),
        power_log: arrayUnion({ power: -acolyte.power, ts: Date.now() }),
        ...(wasCommissioned ? { modmin_count: increment(-1) } : {})
      }); 
      try { 
        await b.commit(); 
      } catch (error) { 
        handleFirestoreError(error, OperationType.WRITE, `crews/${acolyte.crew_id}/leave`); 
      } 
    },
    voteDissolution: async (v: boolean) => {
      if (!acolyte?.crew_id || acolyte.role !== 'Founder') return; // Enforce Founder authority check
      try {
        if (v) {
          // Replace raw updateDoc in initiation with writeBatch for atomicity
          const b = writeBatch(db);
          b.update(doc(db, "crews", acolyte.crew_id), { 
            status: 'DECOMMISSIONING', 
            dissolution_expiry: Timestamp.fromDate(new Date(Date.now() + 168 * 3600000)) 
          });
          await b.commit();
        } else {
          const b = writeBatch(db);
          b.update(doc(db, "crews", acolyte.crew_id), { status: 'ACTIVE', dissolution_expiry: null });
          await b.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `crews/${acolyte.crew_id}/dissolution`);
      }
    }
  };
};