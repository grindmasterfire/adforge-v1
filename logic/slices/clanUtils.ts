import { db, handleFirestoreError, OperationType, callFunction } from '../firebase';
import { AcolyteData } from '../../types';

/**
 * forgeNewClanAction
 * Purpose: Server-side clan forge (forgeClan) — power debit, clan/crew/member
 * links and the ledger entry are server-only writes.
 */
export async function forgeNewClanAction(
  _user: { uid: string },
  acolyte: AcolyteData,
  name: string,
  identity: Record<string, string> = {}
): Promise<string> {
  if (acolyte.role !== 'Founder' || !acolyte.crew_id) {
    throw new Error('CLAN_FORGE_BLOCKED: only Crew Founders may forge a clan');
  }
  try {
    const res = await callFunction<{ success: boolean; clanId: string }>('forgeClan', { name, ...identity });
    return res.clanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clans-forge`);
    throw error;
  }
}

/**
 * applyToClanAction
 * Allows a Crew Founder to submit a membership application to a Clan (server-side).
 */
export async function applyToClanAction(
  _user: any,
  acolyte: any,
  clanId: string,
  _clanName: string,
  statement: string
): Promise<void> {
  if (!acolyte || acolyte.role !== 'Founder' || !acolyte.crew_id) {
    throw new Error('CLAN_APPLY_BLOCKED: only Crew Founders may apply to a Clan');
  }
  try {
    await callFunction('applyToClan', { clanId, statement });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clans/${clanId}/applications`);
  }
}

/**
 * voteOnClanApplicationAction
 * Submits a vote on a pending clan application; tally and resolution are server-side.
 */
export async function voteOnClanApplicationAction(
  _user: any,
  acolyte: any,
  clanId: string,
  applicationId: string,
  vote: boolean
): Promise<void> {
  if (!acolyte || acolyte.role !== 'Founder' || acolyte.clan_id !== clanId) {
    throw new Error('VOTE_BLOCKED: only Founders of member crews may vote');
  }
  try {
    await callFunction('voteOnClanApplication', { clanId, applicationId, vote });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `clans/${clanId}/applications/${applicationId}`);
  }
}
