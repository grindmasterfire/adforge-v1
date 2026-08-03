import { serverTimestamp, doc, writeBatch, increment, collection, getDoc, addDoc, query, where, getDocs, arrayUnion } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AcolyteData } from '../../types';

// Helper for clan-forge ledger transactions
export const buildClanForgeTransaction = (forgeCost: number, name: string) => {
  return { timestamp: serverTimestamp(), type: 'SYSTEM', delta: -forgeCost, message: `[CLAN_FORGE] - CLAN FORGED: ${name}`, ledger_impact: 'POWER', settled: true };
};

/**
 * forgeNewClanAction
 * Purpose: Provision a new Clan document, link the leading Crew, deduct the forge cost, and update user atomically.
 */
export async function forgeNewClanAction(
  user: { uid: string },
  acolyte: AcolyteData,
  name: string
): Promise<string> {
  if (acolyte.role !== 'Founder' || !acolyte.crew_id) {
    throw new Error('CLAN_FORGE_BLOCKED: only Crew Founders may forge a clan');
  }

  const clansForgedTotal = acolyte.clans_forged_total || 0;
  const rawCost = 50000 + (clansForgedTotal * 10000);
  const forgeCost = Math.floor(rawCost);

  if (acolyte.power < forgeCost) {
    throw new Error('INSUFFICIENT_POWER');
  }

  const clanRef = doc(collection(db, "clans"));
  const userRef = doc(db, "users", user.uid);
  const crewRef = doc(db, "crews", acolyte.crew_id);
  const b = writeBatch(db);

  b.set(clanRef, {
    name,
    founder_uid: user.uid,
    status: 'ACTIVE',
    member_crews: [acolyte.crew_id],
    created_at: serverTimestamp(),
    council_seats: {}
  });

  b.update(crewRef, {
    clan_id: clanRef.id
  });

  b.update(userRef, {
    power: increment(-forgeCost),
    clans_forged_total: increment(1),
    clan_id: clanRef.id
  });

  b.set(doc(collection(userRef, "transactions")), buildClanForgeTransaction(forgeCost, name));

  try {
    await b.commit();
    return clanRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clans-forge`);
    throw error;
  }
}

/**
 * applyToClanAction
 * Allows a Crew Founder to submit a membership application to a Clan.
 */
export async function applyToClanAction(
  user: any,
  acolyte: any,
  clanId: string,
  clanName: string,
  statement: string
): Promise<void> {
  if (!acolyte || (acolyte.role !== 'Founder' && !acolyte.isArchitect) || !acolyte.crew_id) {
    throw new Error('CLAN_APPLY_BLOCKED: only Crew Founders may apply to a Clan');
  }

  const crewSnap = await getDoc(doc(db, "crews", acolyte.crew_id));
  if (!crewSnap.exists()) {
    throw new Error('CLAN_APPLY_BLOCKED: crew document not found');
  }
  const crewName = crewSnap.data().name || 'Unknown Crew';

  try {
    const appsRef = collection(db, "clans", clanId, "applications");
    await addDoc(appsRef, {
      crew_id: acolyte.crew_id,
      crew_name: crewName,
      applying_founder_uid: user.uid,
      clan_id: clanId,
      statement: statement.trim(),
      timestamp: Date.now(),
      status: 'PENDING',
      votes_for: 0,
      votes_against: 0,
      voter_uids: []
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clans/${clanId}/applications`);
  }
}

/**
 * voteOnClanApplicationAction
 * Submits a vote on a pending clan application with majority resolution.
 */
export async function voteOnClanApplicationAction(
  user: any,
  acolyte: any,
  clanId: string,
  applicationId: string,
  vote: boolean
): Promise<void> {
  const isArchitect = !!acolyte?.isArchitect;
  if (!isArchitect && (!acolyte || acolyte.role !== 'Founder' || acolyte.clan_id !== clanId)) {
    throw new Error('VOTE_BLOCKED: only Founders of member crews may vote');
  }

  const appRef = doc(db, "clans", clanId, "applications", applicationId);
  const appSnap = await getDoc(appRef);
  if (!appSnap.exists()) {
    throw new Error('VOTE_BLOCKED: application not found');
  }
  const appData = appSnap.data() as any;
  if (appData.status !== 'PENDING') {
    throw new Error('VOTE_BLOCKED: application is no longer pending');
  }

  const voterUids = appData.voter_uids || [];
  if (voterUids.includes(user.uid)) {
    throw new Error('ALREADY_VOTED');
  }

  try {
    const crewsQuery = query(
      collection(db, "crews"),
      where("clan_id", "==", clanId),
      where("status", "==", "ACTIVE")
    );
    const crewsSnap = await getDocs(crewsQuery);
    const totalCrews = crewsSnap.size || 1;

    const newVoterUids = [...voterUids, user.uid];
    const votesFor = appData.votes_for || 0;
    const votesAgainst = appData.votes_against || 0;
    const newVotesFor = vote ? votesFor + 1 : votesFor;
    const newVotesAgainst = !vote ? votesAgainst + 1 : votesAgainst;

    let newStatus = 'PENDING';
    if (newVotesFor > totalCrews / 2) {
      newStatus = 'ACCEPTED';
    } else if (newVotesAgainst >= totalCrews / 2) {
      newStatus = 'DECLINED';
    }

    const batch = writeBatch(db);
    batch.update(appRef, {
      voter_uids: newVoterUids,
      votes_for: newVotesFor,
      votes_against: newVotesAgainst,
      status: newStatus
    });

    if (newStatus === 'ACCEPTED') {
      const clanDocRef = doc(db, "clans", clanId);
      batch.update(clanDocRef, {
        member_crews: arrayUnion(appData.crew_id),
        activeCrews: increment(1)
      });

      const crewDocRef = doc(db, "crews", appData.crew_id);
      batch.update(crewDocRef, {
        clan_id: clanId
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `clans/${clanId}/applications/${applicationId}`);
  }
}
