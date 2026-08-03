import { getFunctions, httpsCallable } from 'firebase/functions';
import { ClanMember } from './constants';

/**
 * handleClanSeedRaffle
 * Purpose: Invokes the seedClanRaffle Cloud Function via httpsCallable for starting alliance drums.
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
  const functions = getFunctions();
  const seedClanRaffle = httpsCallable<any, { success: boolean; raffleId: string }>(functions, 'seedClanRaffle');
  const result = await seedClanRaffle(params);
  return result.data;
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
    // Retrieve the central functions registry instance
    const functions = getFunctions();
    // Solder connection to real backend joinClanRaffle Cloud Function
    const joinRaffle = httpsCallable(functions, 'joinClanRaffle');
    // Execute transactional call passing specified arguments
    await joinRaffle({ raffleId: id, quantity: qty });
  } catch (err: any) {
    // Capture and bubble error securely to terminal console loggers
    console.error('CLAN_JOIN_RAFFLE_ERROR:', err.message);
  }
}

/**
 * generateAllianceMembers
 * Purpose: Dynamically assembles the mock 450-person roster table to keep ClanBridge file size low and compliant.
 * 
 * @returns {ClanMember[]} Complete roster of alliance members.
 */
export function generateAllianceMembers(): ClanMember[] {
  return [
    { uid: 'U1', alias: 'KING_SOLAR', role: 'Founder', clan_role: 'Founder', hill_score: 100000, weight: 100, power: 1500000, crew_name: 'UNIT_01' },
    ...Array.from({ length: 449 }).map((_, i) => ({
      uid: `USER_${i}`,
      alias: `AC_${i.toString().padStart(3, '0')}`,
      role: 'Acolyte',
      clan_role: 'Member',
      hill_score: Math.random() * 50000,
      weight: 10,
      power: Math.random() * 500000,
      crew_name: `UNIT_0${(i % 9) + 1}`
    }))
  ];
}
