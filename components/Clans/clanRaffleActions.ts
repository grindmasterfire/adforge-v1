import { callFunction } from '../../logic/firebase';

/**
 * handleClanSeedRaffle
 * Purpose: Invokes the seedClanRaffle Cloud Function via callFunction for starting alliance drums.
 * 
 * @param {object} params - Input parameters containing name, price, type, stake.
 * @returns {Promise<{ success: boolean, raffleId: string }>} Result of the seeding action.
 */
export async function handleClanSeedRaffle(params: {
  name: string;
  price: number;
  type: string;
  stake: number;
}): Promise<{ success: boolean; raffleId: string }> {
  return callFunction<{ success: boolean; raffleId: string }>('seedClanRaffle', params);
}

/**
 * handleClanJoinRaffle
 * Clan drums live in clan_raffles; the single joinRaffle callable checks both
 * collections, enforces clan membership and debits inside a transaction.
 * Errors are rethrown so the card can show them.
 */
export async function handleClanJoinRaffle(id: string, qty: number): Promise<void> {
  await callFunction('joinRaffle', { raffleId: id, quantity: qty });
}
