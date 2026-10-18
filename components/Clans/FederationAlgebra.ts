/**
 * FEDERATION_ALGEBRA_V1.5 - THE ALLIANCE LOGIC NODE
 * Pure functional utility for federation population math.
 * Enforces: Baron Algebra (Top 20% Vanguard)
 * Enforces: Power Shield Redaction (UID over WorkScore)
 * Enforces: 180 Law (Modmin Census Excluding NCO Sergeants)
 */

export interface RawClanMember {
  uid: string;
  alias: string;
  role: string;
  clan_role: string;
  weight: number;
  power: number; // For calculation only; redacted from UI
  stake_today: number; // server-written stake_points for the current UTC day
  isKnight?: boolean;
  isBannerman?: boolean;
  crew_id?: string;
  crew_name?: string;
}

export interface ProcessedClanMember extends Omit<RawClanMember, 'power'> {
  eternal_hash: string;
  stake_points: number;
  vanguard_rank?: 'KNIGHT' | 'BANNERMAN';
}

/**
 * BARON ALGEBRA SOLDER (Unit 11.1)
 * Knights (⚔️) = Top 5% of Pop., Bannermen next 15% — assigned daily by the server;
 * this only displays them.
 * Bannermen (🚩) = Next 15% of Pop.
 */
export const calculateFederationRanks = (members: RawClanMember[]): ProcessedClanMember[] => {
  // 1. DATA EXTRACTION: Enforce Power Shield & Solder Eternal Hash
  const processed: ProcessedClanMember[] = members.map(m => {
    const { power, ...memberWithoutPower } = m;
    return {
      ...memberWithoutPower,
      eternal_hash: `#${m.uid.slice(0, 8).toUpperCase()}`,
      stake_points: m.stake_today,
      // Rank comes only from the server's daily census (functions/src/vanguard.ts);
      // re-deriving it here would show ranks the server never granted
      vanguard_rank: m.isKnight ? 'KNIGHT' as const : m.isBannerman ? 'BANNERMAN' as const : undefined
    };
  });
  // 2. VOLATILITY LAW: today's biggest stakers first
  return processed.sort((a, b) => b.stake_points - a.stake_points);
};

/**
 * 180 LAW (Unit 11.2): The Commissioned Ceiling.
 * Counting all nodes with weight >= 70 (MOD/ADMIN/KING).
 * EXCLUSION: Sergeants (Weight 90 NCOs) are VETERANS, not BUREAUCRATS.
 */
/**
 * getModminTally
 * Purpose: Count total commissioned officers across the collection and apply ratio limit.
 * Params:
 *   - members (Array): List of member objects containing role and clan_role attributes
 * Canon Reference: Bug #50 — Universal Commissioned Ratio
 */
export const getModminTally = (members: { weight: number; role: string; clan_role: string }[]) => {
  // Canon (Bug #50): Convert the filter to role-string-based: ['Mod', 'Admin', 'Founder', 'King']
  const count = members.filter(m => {
    const roleStr = (m.clan_role || m.role || '').toUpperCase();
    return ['MOD', 'ADMIN', 'FOUNDER'].includes(roleStr);
  }).length;
  
  // Canon (Bug #52): Universal Commissioned Ratio is
  // floor(members.length * 0.4).
  const ceiling = Math.floor(members.length * 0.4);
  
  return {
    count,
    ceiling,
    isCapped: count >= ceiling
  };
};

export const CLAN_FIST = {
  PERMISSIONS: {
    canBanish: (targetInClan: boolean) => targetInClan,
    canMute: (targetInClan: boolean) => targetInClan,
    isRestricted: (field: string) => field === 'crew_id' // Crew ID remains a sovereign unit variable
  }
};