// Static clan raffle pool and filter data — extracted to ClanRafflesData.ts to enforce 250-line cap
import { MirroredPool } from './constants';

export const CLAN_MIRRORED_POOLS: MirroredPool[] = [
  { 
    id: 'drum_alliance_commoner', 
    name: 'Commoner Alliance Drum', 
    price: 5000, 
    pool: 2160000, 
    tickets: 432, 
    limit: 1000, 
    members: 442, 
    expiry: Date.now() + 744 * 3600000, 
    type: 'MONTHLY', 
    tier: 'ORANGE', 
    owned: 2, 
    isRoyalty: false, 
    mirror_type: 'COMMON_ALLIANCE_DRUM', 
    is_alliance_exclusive: true 
  },
  { 
    id: 'drum_alliance_royalty', 
    name: 'Royalty Alliance Drum', 
    price: 10000, 
    pool: 1240000, 
    tickets: 124, 
    limit: 500, 
    members: 82, 
    expiry: Date.now() + 744 * 3600000, 
    type: 'MONTHLY', 
    tier: 'GOLD', 
    owned: 0, 
    isRoyalty: true, 
    mirror_type: 'ROYALTY_ALLIANCE_DRUM', 
    is_alliance_exclusive: true 
  },
  { 
    id: 'drum_alliance_rapid', 
    name: '100 Ticket Rapid Drum', 
    price: 100, 
    pool: 4500, 
    tickets: 45, 
    limit: 100, 
    members: 23, 
    expiry: Date.now() + 2 * 3600000, 
    type: 'CAPPED', 
    tier: 'RED', 
    owned: 0, 
    isRoyalty: false, 
    mirror_type: 'RAPID_DRUM', 
    is_alliance_exclusive: true 
  },
  { 
    id: 'drum_alliance_daily_uncapped', 
    name: 'Daily Dawn Uncapped', 
    price: 250, 
    pool: 35000, 
    tickets: 140, 
    limit: 0, 
    members: 154, 
    expiry: Date.now() + 24 * 3600000, 
    type: 'DAILY_UNCAPPED', 
    tier: 'WHITE', 
    owned: 0, 
    isRoyalty: false, 
    mirror_type: 'DAILY_UNCAPPED', 
    is_alliance_exclusive: true 
  },
  { 
    id: 'drum_alliance_weekly', 
    name: '7-Day Weekly Loop', 
    price: 500, 
    pool: 44500, 
    tickets: 89, 
    limit: 0, 
    members: 302, 
    expiry: Date.now() + 168 * 3600000, 
    type: 'WEEKLY', 
    tier: 'WHITE', 
    owned: 0, 
    isRoyalty: false, 
    mirror_type: 'WEEKLY_DRUM', 
    is_alliance_exclusive: true 
  },
  { 
    id: 'drum_alliance_mega', 
    name: '21-Day Mega Drum', 
    price: 2500, 
    pool: 45000, 
    tickets: 18, 
    limit: 0, 
    members: 509, 
    expiry: Date.now() + 21 * 24 * 3600000, 
    type: 'MEGA_21', 
    tier: 'GOLD', 
    owned: 1, 
    isRoyalty: false, 
    mirror_type: 'MEGA_DRUM', 
    is_alliance_exclusive: true 
  }
];

export const CLAN_RAFFLE_FILTERS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'COMMON_ALLIANCE_DRUM', label: 'COMMONER' },
  { id: 'ROYALTY_ALLIANCE_DRUM', label: 'ROYALTY' },
  { id: 'RAPID_DRUM', label: '100 TICKET RAPID' },
  { id: 'DAILY_UNCAPPED', label: 'DAILY UNCAPPED' },
  { id: 'WEEKLY_DRUM', label: '7 DAY WEEKLY' },
  { id: 'MEGA_DRUM', label: '21 DAY MEGA' }
];
