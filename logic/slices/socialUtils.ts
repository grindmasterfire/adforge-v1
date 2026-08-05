import { serverTimestamp, doc, deleteDoc, updateDoc, setDoc, Timestamp, writeBatch, increment, collection, getDoc, addDoc, runTransaction } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType, callFunction } from '../firebase';
import { AcolyteData } from '../../types';

// Canon Check: Global rank weights hierarchy configurations
export const RANK_WEIGHTS: Record<string, number> = { 
  'Founder': 100, 'Sergeant': 90, 'Admin': 80, 'Mod': 70, 'Knight': 60, 'Bannerman': 50, 'Acolyte': 10 
};

// Canon Duration (30m discipline actions)
export const DISCIPLINE_DURATION = 30 * 60 * 1000;

// Masks financial metrics for sensitive outward UI context displays
export const maskFinancials = (data: AcolyteData | null) => {
  if (!data) return null;
  return { alias: data.alias, hash: `#${data.uid.slice(0, 7).toUpperCase()}`, power: 'REDACTED', production: 'REDACTED', multiplier: '1.00x' };
};

// Helper for crew-forge ledger ledger settlements 
export const buildForgeTransaction = (forgeCost: number, name: string) => {
  return { timestamp: serverTimestamp(), type: 'SYSTEM', delta: -forgeCost, message: `[CREW_FORGE] - CREW FORGED: ${name}`, ledger_impact: 'WALLET', settled: true };
};

/**
 * forgeNewCrewAction
 * Purpose: Invokes the forgeNewCrew Cloud Function to provision a new Crew document and update user state server-side.
 */
export async function forgeNewCrewAction(
  _user: { uid: string },
  _acolyte: AcolyteData,
  name: string
): Promise<void> {
  try {
    await callFunction<{ success: boolean; crewId: string }>('forgeNewCrew', { name });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `crews-forge`);
  }
}


/**
 * applyToCrewAction
 * Purpose: Transmits an atomic application data packet containing applying user metadata and statement.
 */
export async function applyToCrewAction(
  user: { uid: string } | null,
  acolyte: AcolyteData | null,
  cid: string,
  stmt: string
): Promise<void> {
  if (!user || !acolyte) return;
  try {
    await addDoc(collection(db, "crews", cid, "applications"), { 
      crew_id: cid, 
      uid: user.uid, 
      alias: acolyte.alias, 
      power: acolyte.power, 
      current_crew_id: acolyte.crew_id, 
      statement: stmt.slice(0, 2000), 
      timestamp: serverTimestamp(), 
      status: 'PENDING' 
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `crews/${cid}/applications`);
  }
}

/**
 * declineApplicationAction
 * Purpose: Deletes a crew application document to decline it.
 */
export async function declineApplicationAction(crewId: string, aid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "crews", crewId, "applications", aid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `crews/${crewId}/applications/${aid}`);
  }
}

/**
 * initiateTransferAction
 * Purpose: Initiates crew transfer to another recipient.
 */
export async function initiateTransferAction(crewId: string, rid: string): Promise<void> {
  // Before writing to Firestore, fetch the recipient user document and verify is_council === true
  const recipientSnap = await getDoc(doc(db, "users", rid));
  if (!recipientSnap.exists() || recipientSnap.data()?.is_council !== true) {
    throw new Error('TRANSFER_BLOCKED: recipient is not a Council member');
  }

  try {
    await updateDoc(doc(db, "crews", crewId), {
      handshake_status: 'OFFERED',
      pending_recipient_id: rid,
      expiry: Timestamp.fromDate(new Date(Date.now() + 86400000))
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `crews/${crewId}`);
  }
}

/**
 * acceptTransferAction
 * Purpose: Accepts a crew transfer.
 */
export async function acceptTransferAction(crewId: string): Promise<void> {
  try {
    await updateDoc(doc(db, "crews", crewId), { handshake_status: 'ACCEPTED' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `crews/${crewId}`);
  }
}

/**
 * cancelHandshakeAction
 * Purpose: Cancels a pending crew transfer handshake.
 */
export async function cancelHandshakeAction(crewId: string): Promise<void> {
  try {
    await updateDoc(doc(db, "crews", crewId), { handshake_status: 'NULL', pending_recipient_id: null });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `crews/${crewId}`);
  }
}

/**
 * flagPostAction
 * Purpose: Authenticated flag execution using transaction-based duplicate gate logic.
 * Enforces the Weighted Justice System under God Prompt 12.
 */
export async function flagPostAction(
  user: { uid: string },
  acolyte: AcolyteData,
  boardId: string,
  postId: string
): Promise<void> {
  const postRef = doc(db, "world_wall", boardId, "posts", postId);
  const flagRecordId = `${postId}_${user.uid}`;
  // Package 3 Task 2: gembot_flags split — client-written community flags now go to
  // their own collection, separate from server-written gembot_auto_flags.
  const flagRecordRef = doc(db, "gembot_community_flags", flagRecordId);

  await runTransaction(db, async (transaction) => {
    const postSnap = await transaction.get(postRef);
    if (!postSnap.exists()) {
      throw new Error("Post does not exist");
    }
    const postData = postSnap.data();

    // Check if this user has already flagged this post
    const flagRecordSnap = await transaction.get(flagRecordRef);
    const alreadyFlagged = flagRecordSnap.exists();

    // Calculate role weight
    let roleW = RANK_WEIGHTS[acolyte.role || ''] || 10;
    if (roleW === 10) {
      if (acolyte.isKnight) roleW = 60;
      else if (acolyte.isBannerman) roleW = 50;
    }
    const flaggerWeight = acolyte.isArchitect ? 100 : roleW;

    // If weight >= 70, it's an instant removal
    if (flaggerWeight >= 70) {
      transaction.update(postRef, { isVisible: false });
    } else {
      // For sub-70, only increment and check if not already flagged
      if (!alreadyFlagged) {
        const currentFlagCount = (postData.flagCount || 0) + 1;
        const updates: any = { flagCount: increment(1) };
        if (currentFlagCount >= 10) {
          updates.isVisible = false;
        }
        transaction.update(postRef, updates);
      }
    }

    // Repeat flags must no-op instead of erroring, since gembot_community_flags is a create-only collection.
    if (!alreadyFlagged) {
      transaction.set(flagRecordRef, {
        postId,
        boardId,
        flaggerUid: user.uid,
        flaggerWeight,
        targetUid: postData.uid || 'anon',
        timestamp: serverTimestamp(),
        contentSnapshot: postData.content || ''
      });
    }
  });
}

/**
 * blockUserAction
 * Purpose: Signal Firewall, Shelf 02. Permanently block messages from a target UID.
 * Stored in users/{uid}/blocks/{targetUid} subcollection to prevent document size limits.
 */
export async function blockUserAction(
  user: { uid: string },
  targetUid: string
): Promise<void> {
  const blockRef = doc(db, "users", user.uid, "blocks", targetUid);
  try {
    await setDoc(blockRef, {
      targetUid,
      timestamp: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/blocks/${targetUid}`);
  }
}

/**
 * seeLessUserAction
 * Purpose: Signal Firewall, Shelf 02. Temporarily mute messages from a target UID for 7 days.
 * Stored in users/{uid}/mutes/{targetUid} subcollection to prevent document size limits.
 */
export async function seeLessUserAction(
  user: { uid: string },
  targetUid: string
): Promise<void> {
  const muteRef = doc(db, "users", user.uid, "mutes", targetUid);
  const expiry = Date.now() + (7 * 24 * 60 * 60 * 1000);
  try {
    await setDoc(muteRef, {
      targetUid,
      expiry
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/mutes/${targetUid}`);
  }
}


