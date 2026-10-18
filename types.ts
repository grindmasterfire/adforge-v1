export enum ViewState {
  SPLASH = 'SPLASH',
  LOGIN = 'LOGIN',
  MAINNAV = 'MAINNAV',
  OFFERWALL = 'OFFERWALL',
  WORLDWALL = 'WORLDWALL',
  BREADLOOP = 'BREADLOOP',
  RAFFLES = 'RAFFLES',
  CREWS = 'CREWS',
  CLANS = 'CLANS',
  REFERRALS = 'REFERRALS',
  WALLETANDPROFILE = 'WALLETANDPROFILE',
  INVENTORY = 'INVENTORY'
}

export type TransactionType = 'PRODUCTION' | 'SETTLEMENT' | 'RAFFLE' | 'PAYOUT' | 'SYSTEM' | 'AMOE_TICKET';
// ESCROW = waiting on the sponsor; PENDING = raffle win inside its 24h hold
export type LedgerImpact = 'WALLET' | 'ESCROW' | 'PENDING';
export type HandshakeStatus = 'NULL' | 'OFFERED' | 'ACCEPTED';

export interface AcolyteTransaction {
  id: string;
  timestamp: any;
  type: TransactionType;
  delta: number;
  message: string;
  ledger_impact: LedgerImpact;
  settled?: boolean;
  matrix?: {
    drum_volume: number;
    member_count: number;
    tier_id: string;
    forensic_serial?: string;
  };
}

export interface AcolyteData {
  uid: string;
  alias: string;
  role: string;
  power: number; 
  multiplier: number;
  wallet_balance: number;
  escrow_balance: number;
  pending_winnings: number; // raffle wins in their 24h hold
  streak: number; 
  last_ritual: any;
  last_chaos_post?: any;
  crew_id: string | null;
  clan_id: string | null;
  clan_role?: string | null; // clan-appointed rank (Admin/Mod/Sergeant), server-written
  referral_count: number;
  referral_points?: number;
  network_t2_count?: number; // server headcount of tier 2 recruits (referral.ts)
  network_t3_count?: number;
  network_t4_count?: number;
  referred_by?: string | null;
  bounty_claimed?: boolean;
  isTop100?: boolean;
  isBannerman?: boolean;
  isKnight?: boolean;
  gem_contact_type?: string;
  pii_violations?: number;
  social_engineering_violations?: number;
  hasWinningCelebration?: boolean;
  crews_forged_total: number;
  clans_forged_total?: number;
  // Flag to trace if World Wall guidelines has been signed in Firestore
  world_wall_signed?: boolean;
  // Vanguard & Summons Nodes
  sum_stakes?: number;
  production_24h?: number;
  summons_expiry?: number;
  room_mute_expiry?: number;
  room_boot_expiry?: number;
  isBooted?: boolean;
  isBanned?: boolean;
  isMuted?: boolean;
  breadloop_today?: number;
  last_breadloop_at?: any;
  // Canon (Bug #51): is_council is a boolean flag indicating if the Founder holds a Council seat
  is_council?: boolean;
  // Signal Firewall (Shelf 02): Personal display-layer filters
  blocked_uids?: string[];
  muted_uids?: Record<string, number>; // uid -> expiry timestamp (ms)
}

export interface CrewData {
  id: string;
  name: string;
  founder_id: string;
  handshake_status: HandshakeStatus;
  pending_recipient_id: string | null;
  expiry: any;
  status: 'ACTIVE' | 'DECOMMISSIONING' | 'DRAFT';
  members_count: number;
  total_power: number;
  kings_count: number;
  dissolution_expiry?: any;
}

export interface CrewSignal {
  id: string;
  author: string;
  uid: string;
  content: string;
  timestamp: number;
  isPrivate: boolean;
  isEnclave: boolean;
}

export interface RaffleData {
  id: string;
  name: string;
  price: number;
  pool: number;
  tickets: number;
  members: number;
  expiry: number;
  type: 'DAILY' | 'DAILY_UNCAPPED' | 'WEEKLY' | 'MEGA_21' | 'CAPPED';
  tier: 'WHITE' | 'ORANGE' | 'GOLD' | 'YELLOW' | 'RED';
  owned: number;
  isRoyalty: boolean;
}

export interface CrewApplication {
  id: string;
  crew_id: string;
  uid: string;
  alias: string;
  power: number;
  current_crew_id: string | null;
  current_crew_name: string | null;
  statement: string;
  timestamp: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
}

export interface ClanCrewApplication {
  id: string;
  crew_id: string;
  crew_name: string;
  applying_founder_uid: string;
  clan_id: string;
  statement: string;
  timestamp: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
  votes_for: number;
  votes_against: number;
  voter_uids: string[];
}

export interface BrainContextType {
  view: ViewState;
  setView: (view: ViewState) => void;
  acolyte: AcolyteData | null;
  crew: CrewData | null;
  transactions: AcolyteTransaction[];
  loading: boolean;
  summitEngine: { ds: number; dr: number; dc: number; multiplier: number };
  updateAlias: (newAlias: string) => Promise<void>;
  maintainStreak: () => Promise<void>;
  initiateTransfer: (recipientId: string) => Promise<void>;
  acceptTransfer: () => Promise<void>;
  sealDeed: () => Promise<void>;
  cancelHandshake: () => Promise<void>;
  settleArrears: () => Promise<void>;
  forceIdentitySolder: () => Promise<void>;
  logout: () => Promise<void>;
  recordChaosPost: () => Promise<void>;
  clearCelebration: () => Promise<void>;
  generateForensicProof: (drumHash: string, ticketId: string) => string;
  forgeNewCrew: (name: string, identity?: Record<string, string>) => Promise<void>;
  forgeNewClan: (name: string, identity?: Record<string, string>) => Promise<string | undefined>;
  applyToClan: (clanId: string, clanName: string, statement: string) => Promise<void>;
  voteOnClanApplication: (clanId: string, applicationId: string, vote: boolean) => Promise<void>;
  postSignal: (content: string, isPrivate: boolean, isEnclave: boolean) => Promise<void>;
  matrixAction: (targetUid: string, action: string, payload?: any) => Promise<void>;
  voteDissolution: (vote: boolean) => Promise<void>;
  applyToCrew: (crewId: string, statement: string) => Promise<void>;
  acceptApplication: (appId: string) => Promise<void>;
  declineApplication: (appId: string) => Promise<void>;
  leaveCrew: () => Promise<void>;
  inboxItems: InboxItem[];
  markInboxRead: (id: string) => Promise<void>;
}

// InboxItem — winner receipt written by closeRaffle Cloud Function
// Canon: hash-only result, no winner identity exposed publicly
export interface InboxItem {
  id: string;              // Firestore document ID
  type: 'RAFFLE_WIN';      // Receipt type
  raffleId: string;        // Drum document ID
  name: string;            // Drum name
  price: number;           // Ticket price in coins
  serial: string;          // Winning ticket serial e.g. T-XXXXX
  amount_won: number;      // 75% jackpot credited to wallet
  pot_coins: number;       // Total drum pot
  vault_coins: number;     // 15% retained vault
  platform_coins: number;  // 10% platform cut
  drum_hash: string;       // SHA256 forensic proof of draw
  created_at: number;      // Timestamp
  read: boolean;           // Unread state — false on creation
}