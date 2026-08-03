/**
 * RAFFLE_CONSTANTS_V1.3 - THE BLUEPRINT
 * Enforces the Rafflecult Constitution and Eternal ID Law.
 */

export type RaffleType = 'DAILY' | 'DAILY_UNCAPPED' | 'WEEKLY' | 'MEGA_21' | 'CAPPED' | 'PRIVATE_MONTHLY' | 'COMMON_ALLIANCE_DRUM' | 'ROYALTY_ALLIANCE_DRUM' | 'CREW_COMMONER_DRUM' | 'CREW_ROYALTY_DRUM';
export type RaffleTier = 'WHITE' | 'ORANGE' | 'GOLD' | 'YELLOW' | 'RED';

export interface RaffleData {
  id: string;
  name: string;
  price: number;
  pool: number;
  tickets: number;
  members: number;
  expiry: number;
  type: RaffleType;
  tier: RaffleTier;
  owned: number;
  isRoyalty: boolean;
  status?: 'TURNING' | 'CLOSED' | 'CALLED';
  winnerHash?: string;
  drumHash?: string;
}

export interface TicketData {
  id: string;
  drumId: string;
  drumName: string;
  status: 'ACTIVE' | 'DRAWING' | 'WIN' | 'LOSS';
  timestamp: number;
  isRoyalty?: boolean;
}

// THE PHYSICS: 75/15/10 SPLIT
export const PHYSICS = {
  JACKPOT: 0.75,
  VAULT: 0.15,
  HOUSE: 0.10,
  AWS_SHIELD_MS: 60000 // +60s Jitter Buffer
};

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

/**
 * Triple Hash Law: Forensic Proof
 */
export const generateForensicProof = (drumHash: string, ticketHash: string): string => {
  return `${drumHash} : ${ticketHash}`.toUpperCase();
};

// CHROMATIC TIER SOLDER (5-LAYER FIRE PALETTE)
export const TIER_CONFIG = {
  CAPPED: { border: 'border-[#FF5E00]', text: 'text-[#FF5E00]', label: 'DAILY CAPPED' },
  DAILY_UNCAPPED: { border: 'border-[#D32F2F]', text: 'text-[#D32F2F]', label: 'DAILY UNCAPPED' },
  WEEKLY: { border: 'border-[#FAFAFA]', text: 'text-[#FAFAFA]', label: '7-DAY WEEKLY' },
  MEGA_21: { border: 'border-[#FFD600]', text: 'text-[#FFD600]', label: '21-DAY MEGA' },
  DAILY: { border: 'border-[#FF5E00]', text: 'text-[#FF5E00]', label: 'DAILY' },
  PRIVATE_MONTHLY: { border: 'border-[#FFD600]', text: 'text-[#FFD600]', label: 'PRIVATE MONTHLY' },
  COMMON_ALLIANCE_DRUM: { border: 'border-[#FF5E00]', text: 'text-[#FF5E00]', label: 'Commoner Alliance Drum' },
  ROYALTY_ALLIANCE_DRUM: { border: 'border-[#FFD600]', text: 'text-[#FFD600]', label: 'Royalty Alliance Drum' },
  CREW_COMMONER_DRUM: { border: 'border-[#FF5E00]', text: 'text-[#FF5E00]', label: 'Commoner Drum' },
  CREW_ROYALTY_DRUM: { border: 'border-[#FFD600]', text: 'text-[#FFD600]', label: 'Royalty Drum' }
};
