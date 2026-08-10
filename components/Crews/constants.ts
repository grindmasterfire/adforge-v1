import { CrewData, CrewSignal, RaffleData } from '../../types';

export interface RegistryCrew extends CrewData {
  multiplier: number;
  clan_name?: string;
  clan_id: string | null;
  manifesto: string;
  emblem?: string;
}

export interface CrewRaffle extends RaffleData {
  crew_id: string;
  isRoyalty: boolean;
  isCompleted?: boolean;
}

export const MOCK_REGISTRY: RegistryCrew[] = [
  { 
    id: 'C1', 
    name: 'VOID_WALKERS', 
    founder_id: 'U10', 
    handshake_status: 'NULL', 
    pending_recipient_id: null, 
    expiry: null, 
    status: 'ACTIVE', 
    members_count: 42, 
    total_power: 45000000, 
    kings_count: 3, 
    multiplier: 1.2125, 
    clan_id: 'CLAN_X', 
    clan_name: 'THE_VOID', 
    // Copy pass: internal "PRODUCTION NODES" identifier replaced with user-facing phrasing
    manifesto: 'WE WALK THE BORDER OF THE DIGITAL ABYSS. ONLY THE STRONGEST SURVIVE. NO LAGGARDS. NO MERCY. 90/10 IS THE LAW.',
    emblem: '🏴‍C' 
  },
  { 
    id: 'C2', 
    name: 'SILENT_KINGS', 
    founder_id: 'U11', 
    handshake_status: 'NULL', 
    pending_recipient_id: null, 
    expiry: null, 
    status: 'ACTIVE', 
    members_count: 8, 
    total_power: 12000000, 
    kings_count: 1, 
    multiplier: 1.0850, 
    clan_id: null, 
    manifesto: 'A LONE CREW SEEKING PURITY IN PRODUCTION. WE OPERATE IN THE SHADOWS.', 
    emblem: '👑' 
  },
  { 
    id: 'C3', 
    name: 'NEON_HEISTERS', 
    founder_id: 'U12', 
    handshake_status: 'NULL', 
    pending_recipient_id: null, 
    expiry: null, 
    status: 'ACTIVE', 
    members_count: 50, 
    total_power: 80000000, 
    kings_count: 5, 
    multiplier: 1.2625, 
    clan_id: 'CLAN_Y', 
    clan_name: 'SYNTH_SYNDICATE', 
    manifesto: 'THE MAXIMUM MULTIPLIER IS NOT A GOAL, IT IS A REQUIREMENT. WE ARE THE ELITE.', 
    emblem: '⚡' 
  },
];

export const MOCK_SIGNALS: CrewSignal[] = [
  { id: 'S1', author: 'FOUNDER_PRIME', uid: 'U1', content: 'Protocol stable. Extraction rates optimal. Prepare for the 90/10 split.', timestamp: Date.now() - 3600000, isPrivate: false, isEnclave: false },
  { id: 'S2', author: 'SERGEANT_STRIKE', uid: 'U2', content: 'Secure signal: Perimeter secure. Vault at 98%.', timestamp: Date.now() - 1800000, isPrivate: true, isEnclave: true },
];

export const MOCK_CREW_RAFFLES: CrewRaffle[] = [
  { id: 'CR_01', crew_id: 'C1', name: 'MONTHLY_VOID_RAID', price: 50, pool: 125000, tickets: 0, members: 42, expiry: Date.now() + 648000000, type: 'CAPPED', tier: 'ORANGE', owned: 10, isRoyalty: false },
  { id: 'CR_02', crew_id: 'C1', name: 'SULTAN_MONTHLY_VAULT', price: 500, pool: 850000, tickets: 0, members: 18, expiry: Date.now() + 1800000000, type: 'CAPPED', tier: 'GOLD', owned: 0, isRoyalty: true },
  { id: 'CR_03', crew_id: 'C1', name: 'HISTORICAL_ARCHIVE_01', price: 100, pool: 500000, tickets: 0, members: 50, expiry: Date.now() - 1000, type: 'CAPPED', tier: 'WHITE', owned: 0, isRoyalty: true, isCompleted: true },
];