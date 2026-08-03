// Mock data extracted to RafflesMockData.ts to enforce 250-line cap — remove before ship
import { RaffleData, TicketData } from './Raffles/constants';

export const MOCK_RAFFLES: RaffleData[] = [
  { id: 'mock-1', name: 'ALPHA STRIKE', price: 10, pool: 1250, tickets: 42, members: 18, expiry: Date.now() + 3600000, type: 'CAPPED', tier: 'ORANGE', owned: 3, isRoyalty: false, status: 'TURNING' },
  { id: 'mock-2', name: 'MIDNIGHT RUSH', price: 25, pool: 4800, tickets: 96, members: 34, expiry: Date.now() + 43200000, type: 'DAILY_UNCAPPED', tier: 'ORANGE', owned: 0, isRoyalty: false, status: 'TURNING' },
  { id: 'mock-3', name: 'WEEKLY VAULT', price: 100, pool: 18500, tickets: 210, members: 87, expiry: Date.now() + 432000000, type: 'WEEKLY', tier: 'BLUE' as any, owned: 5, isRoyalty: false, status: 'TURNING' },
  { id: 'mock-4', name: 'MEGA CLEAVE', price: 500, pool: 92000, tickets: 340, members: 156, expiry: Date.now() + 1814400000, type: 'MEGA_21', tier: 'RED', owned: 1, isRoyalty: false, status: 'TURNING' },
];

export const MOCK_TICKETS: TicketData[] = [
  { id: 'T-7QZX4K9PL2', drumId: 'mock-1', drumName: 'ALPHA STRIKE', status: 'ACTIVE', timestamp: Date.now() - 1800000, isRoyalty: false },
  { id: 'T-M3W8VD1JN6', drumId: 'mock-3', drumName: 'WEEKLY VAULT', status: 'ACTIVE', timestamp: Date.now() - 86400000, isRoyalty: false },
];

export const MOCK_HISTORY: RaffleData[] = [
  { id: 'mock-h1', name: 'CLOSED VAULT', price: 50, pool: 6200, tickets: 124, members: 61, expiry: Date.now() - 86400000, type: 'WEEKLY', tier: 'BLUE' as any, owned: 2, isRoyalty: false, status: 'CLOSED', winnerHash: 'T-9KLM2XQPZR', drumHash: '8F3A9C2E1B7D4A6F5E8C9D1A2B3C4D5E6F7A8B9C0D1E2F3A4B5C6D7E8F9A0B1C' },
];
