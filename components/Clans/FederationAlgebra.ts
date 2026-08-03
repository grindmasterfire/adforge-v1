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
  alliance_tickets: number;
  public_tickets: number;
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
 * Knights (⚔️) = Top 5% of Pop.
 * Bannermen (🚩) = Next 15% of Pop.
 */
export const calculateFederationRanks = (members: RawClanMember[]): ProcessedClanMember[] => {
  const activePop = members.length;
  const knightCount = Math.ceil(activePop * 0.05);
  const bannermanCount = Math.ceil(activePop * 0.15);

  // 1. DATA EXTRACTION: Enforce Power Shield & Solder Eternal Hash
  const baseProcessed: ProcessedClanMember[] = members.map(m => {
    const { power, ...memberWithoutPower } = m;
    return {
      ...memberWithoutPower,
      eternal_hash: `#${m.uid.slice(0, 8).toUpperCase()}`,
      // Stake Point Physic: Alliance Tickets are Weighted 1:1, Public 1:0.5
      stake_points: m.alliance_tickets + (m.public_tickets / 2)
    };
  });

  // 2. VOLATILITY LAW: Sort by Stake Action
  const sorted = [...baseProcessed].sort((a, b) => b.stake_points - a.stake_points);

  // 3. ASSIGN BARON STATUS
  return sorted.map((m, idx) => {
    if (idx < knightCount) return { ...m, vanguard_rank: 'KNIGHT' as const };
    if (idx < knightCount + bannermanCount) return { ...m, vanguard_rank: 'BANNERMAN' as const };
    return m;
  });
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