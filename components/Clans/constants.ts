/**
 * CLAN_CONSTANTS_V1.3 - THE FEDERATION BLUEPRINT
 * Enforces the 450-member algebra and the Eternal ID Law.
 */

import { RaffleData } from '../../types';

export const FEDERATION_ALGEBRA = {
  POPULATION: 450,
  MAX_CREWS: 9,
  KNIGHT_COUNT: 23,     // Top 5%
  BANNERMAN_COUNT: 68,  // Next 15%
  VANGUARD_TOTAL: 91,   // Combined
  FORGE_PRICE_POWER: 50000
};

export interface ClanVitals {
  id: string;
  name: string;
  sigil: string;
  power: number;
  activeCrews: number;
  vanguardStrength: number;
  status: 'ACTIVE' | 'DRAFT' | 'OFFLINE' | 'DISSOLVING' | 'DISSOLVED';
}

export interface ClanData extends ClanVitals {
  crews_count: number;
}

export interface ClanMember {
  uid: string;
  alias: string;
  role: string;
  power: number;
  clan_role: string;
  hill_score: number;
  weight: number;
  crew_name?: string;
  sum_stakes?: number;
  production_24h?: number;
  is_council?: boolean;
  isKnight?: boolean;
  isBannerman?: boolean;
}

export interface MirroredPool extends RaffleData {
  mirror_type: string;
  is_alliance_exclusive: boolean;
  limit?: number;
}

export interface SatelliteCrew {
  id: string;
  name: string;
  power: number;
  members: number;
}

/**
 * Eternal ID Law: ADF-R-YYYYMMDDHHMM-[6-CHAR-HASH]
 */
export const generateDrumHash = (): string => {
  const now = new Date();
  const dateStr = now.toISOString().replace(/[-T:]/g, '').slice(0, 12);
  const hash = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ADF-R-${dateStr}-${hash}`;
};

/**
 * Eternal ID Law: T-[10-CHAR-HASH]
 */
export const generateTicketHash = (): string => {
  const hash = Math.random().toString(36).slice(2, 12).toUpperCase();
  return `T-${hash}`;
};

// CHROMATIC TIER SOLDER (FIRE PALETTE)
export const TIER_CONFIG = {
  COMMON_ALLIANCE_DRUM: { border: 'border-[#FF5E00]', text: 'text-[#FF5E00]', label: 'COMMONER ALLIANCE DRUM' },
  ROYALTY_ALLIANCE_DRUM: { border: 'border-[#FFD600]', text: 'text-[#FFD600]', label: 'ROYALTY ALLIANCE DRUM' },
  DAILY: { border: 'border-[#D32F2F]', text: 'text-[#D32F2F]', label: 'DAILY MIRROR' },
  WEEKLY: { border: 'border-[#FAFAFA]', text: 'text-[#FAFAFA]', label: 'WEEKLY MIRROR' },
  MEGA: { border: 'border-[#FFF200]', text: 'text-[#FFF200]', label: 'MEGA MIRROR' }
};

export const MOCK_CLAN_DATA: ClanVitals = {
  id: 'ADF-C-2026-SOLAR',
  name: 'THE_SOLAR_RECON',
  sigil: '☀️',
  power: 450000000,
  activeCrews: 7,
  vanguardStrength: 82,
  status: 'ACTIVE'
};

export const MOCK_SATELLITES: SatelliteCrew[] = [
  { id: 'C1', name: 'VOID_WALKERS', power: 120000000, members: 50 },
  { id: 'C2', name: 'NEON_HEISTERS', power: 85000000, members: 48 },
  { id: 'C3', name: 'SILENT_KINGS', power: 45000000, members: 42 },
  { id: 'C4', name: 'CYBER_PUNKS', power: 32000000, members: 40 },
  { id: 'C5', name: 'GRID_RUNNERS', power: 28000000, members: 38 },
  { id: 'C6', name: 'DATA_GHOSTS', power: 22000000, members: 35 },
  { id: 'C7', name: 'STRIKE_FORCE', power: 18000000, members: 30 },
  { id: 'EMPTY', name: '[ VACANT_SLOT ]', power: 0, members: 0 },
  { id: 'EMPTY2', name: '[ VACANT_SLOT ]', power: 0, members: 0 },
];