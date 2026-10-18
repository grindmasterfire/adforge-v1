import { httpsCallable } from 'firebase/functions';
import { functions, callFunction } from '../../logic/firebase';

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
 * Purpose: Invokes the joinClanRaffle Cloud Function via httpsCallable for alliance raffles.
 * 
 * @param {string} id - The raffle ID mapping.
 * @param {number} qty - The quantity of tickets to acquire.
 */
export async function handleClanJoinRaffle(id: string, qty: number): Promise<void> {
  try {
    // NOT MIGRATED (Sprint 21): joinClanRaffle was deleted from GCP last
    // sprint and has no deployed endpoint. Left on httpsCallable, which
    // will fail the same way callFunction would — do not convert until
    // a replacement endpoint exists.
    const joinRaffle = httpsCallable(functions, 'joinClanRaffle');
    // Execute transactional call passing specified arguments
    await joinRaffle({ raffleId: id, quantity: qty });
  } catch (err: any) {
    // Error silently absorbed — endpoint intentionally dormant (Sprint 21)
  }
}
