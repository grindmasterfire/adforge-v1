import { useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, serverTimestamp, collection, setDoc, updateDoc } from '@firebase/firestore';
import { db, OperationType, handleFirestoreError, callFunction } from '../firebase';
import { AcolyteData, CrewData } from '../../types';
import { gembotSentinel } from '../sentinel';

// Canon (Bug #50 Correction): Offload constants and helpers to socialUtils to respect the strict 250-line file limit
import {
  RANK_WEIGHTS, maskFinancials,
  declineApplicationAction, forgeNewCrewAction,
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

  const forgeNewCrew = useCallback(async (name: string, identity: Record<string, string> = {}) => {
    if (!user || !acolyte) return;
    await forgeNewCrewAction(user, acolyte, name, identity);
  }, [user, acolyte]);

  const forgeNewClan = useCallback(async (name: string, identity: Record<string, string> = {}): Promise<string | undefined> => {
    if (!user || !acolyte) return;
    return await forgeNewClanAction(user, acolyte, name, identity);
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

      if (act === 'BUMP_CALL') {
        try {
          // Server time only — rules reject any other value, so the cooldown can't be backdated
          await updateDoc(doc(db, "users", user.uid), { last_bump_at: serverTimestamp() });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
        }
        return;
      }


      if (act === 'BESTOW_RANK' || act === 'PROMOTE') {
        if (!(RANK_WEIGHTS[acolyte.role] >= 80)) return;

        // Canon: Retrieve the rank string to assign
        const rankToBestow = pld?.newRole || pld?.rank;

        // Check for Sergeant promotion which requires EXACTLY Founder
        if (rankToBestow === 'Sergeant' && acolyte.role !== 'Founder') {
          throw new Error('UNAUTHORIZED — Only Founders can bestow the Sergeant rank.');
        }

        // Every rank change (Mod/Admin/Sergeant, or back to Acolyte) goes to bestowRank,
        // which enforces the 40% cap and rank order. Demote-to-Acolyte used to fall
        // through to BESTOW_KNIGHT and mint a permanent Knight.
        await callFunction('bestowRank', { crewId: acolyte.crew_id, targetUid, newRole: rankToBestow });
        return;
      }

      // Server-side — role/crew_id/isBooted/etc. are locked fields or another user's
      // doc entirely, rejected by firestore.rules for a client write. See crewModAction
      // Cloud Function.
      // Enclave BANISH = boot from the crew; clan enclave mute = the clan's 30-minute mute
      if (act === 'BANISH') {
        await callFunction('crewModAction', { crewId: acolyte.crew_id, targetUid, action: 'BOOT' });
        return;
      }
      if (act === 'CLAN_MUTE') {
        await callFunction('clanMuteMember', { clanId: acolyte.clan_id, targetUid });
        return;
      }
      const crewModActions = ['MUTE', 'UNMUTE', 'SUMMONS', 'RESTORE', 'STRIP_RANK', 'BOOT', 'BAN'];
      if (crewModActions.includes(act)) {
        await callFunction('crewModAction', { crewId: acolyte.crew_id, targetUid, action: act });
        return;
      }

      // World Wall moderation (ControlDrawer.tsx) — user-level, no crew relationship.
      // See worldWallModAction Cloud Function.
      if (act === 'MUTE_ROOM' || act === 'BOOT_ROOM') {
        await callFunction('worldWallModAction', { targetUid, action: act });
        return;
      }
    } catch (error: any) {
      // Show the server's reason (rank, cap, immunity) instead of failing silently
      window.alert(error?.message || 'That action was refused.');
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
      // Server-side — role and crew_id are locked fields, client batch writes to another
      // user's doc are rejected by firestore.rules. See acceptCrewApplication Cloud Function.
      try {
        await callFunction('acceptCrewApplication', { crewId: acolyte.crew_id, applicationId: aid });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `crews/${acolyte.crew_id}/applications/${aid}-accept`);
      }
    },
    declineApplication: async (aid: string) => { if (acolyte?.crew_id) { await declineApplicationAction(acolyte.crew_id, aid); } },
    // Deed handshake is server-only: founder_id/role changes can't be client-written
    initiateTransfer: async (rid: string) => {
      try { await callFunction('initiateDeedTransfer', { recipientUid: rid }); }
      catch (error) { handleFirestoreError(error, OperationType.WRITE, `crews/deed-offer`); }
    },
    acceptTransfer: async () => {
      try { await callFunction('acceptDeedTransfer', {}); }
      catch (error) { handleFirestoreError(error, OperationType.WRITE, `crews/deed-accept`); }
    },
    sealDeed: async () => {
      try { await callFunction('sealDeed', {}); }
      catch (error) { handleFirestoreError(error, OperationType.WRITE, `crews/deed-seal`); }
    },
    cancelHandshake: async () => {
      try { await callFunction('cancelDeedTransfer', {}); }
      catch (error) { handleFirestoreError(error, OperationType.WRITE, `crews/deed-cancel`); }
    },
    leaveCrew: async () => {
      if (!user || !acolyte?.crew_id) return;
      // Server-side exit: role reset + crew counters are server-only fields
      try {
        await callFunction('leaveCrew', {});
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `crews/${acolyte.crew_id}/leave`);
      }
    },
    voteDissolution: async (v: boolean) => {
      if (!acolyte?.crew_id || acolyte.role !== 'Founder') return;
      try {
        await callFunction('setCrewDissolution', { dissolve: v });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `crews/${acolyte.crew_id}/dissolution`);
      }
    }
  };
};