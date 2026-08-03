/**
 * WORLD_WALL_DATA_V1.3
 * Clinical metadata repository for Sector mapping and Board Indexing.
 */

export interface Board {
  id: string;
  tagline: string;
  sector: string;
  entree: string;
  gate?: 'GREEN' | 'YELLOW' | 'RED' | 'BLACK';
}

export interface Sector {
  name: string;
  color: string;
}

export const SECTOR_LABELS: Sector[] = [
  { name: "OFFICE OF GEMBOT", color: "#FFD600" },
  { name: "ADFORGE SYCAMORES", color: "#FF5E00" },
  { name: "Ad&F LABORATORIES", color: "#FAFAFA" },
  { name: "the gates", color: "#D32F2F" },
  { name: "THE GOOD LIFE", color: "#FFD600" } // Changed to AdForge Gold — Sprint 12 Day 2
];

export const BOARD_DATA: Board[] = [
  // SECTOR A: OFFICE OF GEMBOT
  {
    id: "/OFFICE/",
    tagline: "Liaison & News",
    sector: "OFFICE OF GEMBOT",
    entree: "The Liaison Node. AdForge News, Infrastructure Logs, and Suggestions. Little Gem (Sub-Model) filters the signal here for the Architect."
  },
  // SECTOR B: ADFORGE SYCAMORES
  {
    id: "/SALLY/",
    tagline: "Extreme Couponing",
    sector: "ADFORGE SYCAMORES",
    entree: "Sally Coupon. Extreme strategy for rebate stacking and arbitrage loopholes."
  },
  {
    id: "/TAVERN/",
    tagline: "Crew Politics",
    sector: "ADFORGE SYCAMORES",
    entree: "Coat and Arms Tavern. Crew politics, Clan diplomacy, and recruitment."
  },
  {
    id: "/OFFERWALL/",
    tagline: "Payout Proofs",
    sector: "ADFORGE SYCAMORES",
    entree: "The Ledger. Payout proofs, clinical math audits, and protecting the 90/10 split."
  },
  {
    id: "/CULT/",
    tagline: "Raffle Strategy",
    sector: "ADFORGE SYCAMORES",
    entree: "The Raffle Ways. Deep analysis of drum probability and strategic seeding."
  },
  {
    id: "/RAIDS/",
    tagline: "Group Bounties",
    sector: "ADFORGE SYCAMORES",
    entree: "Pirates vs. Vikings. Group coordination for high-value off-platform bounties."
  },
  // SECTOR C: Ad&F LABORATORIES
  {
    id: "/BIZ/",
    tagline: "Markets & Money",
    sector: "Ad&F LABORATORIES",
    entree: "Business. External markets, Crypto, Stocks, and bounty fluctuations."
  },
  {
    id: "/ADFORGESEC/",
    tagline: "Tech & Security",
    sector: "Ad&F LABORATORIES",
    entree: "Tech & Security. Linux, phone farming hardware, and cybersecurity."
  },
  {
    id: "/UNIV/",
    tagline: "Higher Learning",
    sector: "Ad&F LABORATORIES",
    entree: "University. Intellectual pursuits. Science, literature, and high-level learning"
  },
  {
    id: "/AFFIRMATIONS/",
    tagline: "Daily Motivation",
    sector: "Ad&F LABORATORIES",
    entree: "Spirit repair, morning mirror prep talks, mottos to live by."
  },
  // SECTOR D: the gates
  {
    id: "/CHATTERBOX/",
    tagline: "Fast Talk",
    sector: "the gates",
    entree: "The Random Party. AOL-style high-speed chatter.",
    gate: 'GREEN'
  },
  {
    id: "/BANTER/",
    tagline: "Deep Threads",
    sector: "the gates",
    entree: "Deep Threads. Consistent social networking for adults.",
    gate: 'GREEN'
  },
  {
    id: "/DEBATE/",
    tagline: "Intellectual Arena",
    sector: "the gates",
    entree: "The Hill. Intellectual arena for hard-line stances.",
    gate: 'YELLOW'
  },
  {
    id: "/DISCOURSE/",
    tagline: "Politics & Religion",
    sector: "the gates",
    entree: "Society. Targeted discussion on Politics and Religion around the world and history.",
    gate: 'YELLOW'
  },
  {
    id: "/DRAMA/",
    tagline: "Member Conflicts",
    sector: "the gates",
    entree: "Tracking conflicts between members and units.",
    gate: 'RED'
  },
  {
    id: "/ROASTING/",
    tagline: "Rivalry Zone",
    sector: "the gates",
    entree: "High-friction rivalries. Expect to be Offended.",
    gate: 'RED'
  },
  {
    id: "/CHAOSROT/",
    tagline: "Pure Chaos",
    sector: "the gates",
    entree: "Random. Total noise. Pure signal chaos.",
    gate: 'BLACK'
  },
  // SECTOR E: THE GOOD LIFE
  {
    id: "/STOP/",
    tagline: "Gaming Hub",
    sector: "THE GOOD LIFE",
    entree: "Gaming strategy and platform news (Nintendo Power style)."
  },
  {
    id: "/DOJO/",
    tagline: "Body & Mind",
    sector: "THE GOOD LIFE",
    entree: "Fitness. Maintaining the body, mind, soul."
  },
  {
    id: "/AUTO/",
    tagline: "Vehicle Talk",
    sector: "THE GOOD LIFE",
    entree: "Discussion of vehicles—the ultimate winner’s purchase."
  },
  {
    id: "/WILD/",
    tagline: "Nature & Survival",
    sector: "THE GOOD LIFE",
    entree: "Nature and survival; escaping the digital void."
  },
  {
    id: "/STUDIO/",
    tagline: "Audio & Music",
    sector: "THE GOOD LIFE",
    entree: "Music, gear, and industrial sound design."
  },
  {
    id: "/ALLEY/",
    tagline: "Tabletop Games",
    sector: "THE GOOD LIFE",
    entree: "Dice, tabletop strategy, and physical gaming."
  },
  {
    id: "/DRIP/",
    tagline: "Style & Fashion",
    sector: "THE GOOD LIFE",
    entree: "Swag and unit identity/emblems."
  },
  {
    id: "/KITCHEN/",
    tagline: "Food & Fuel",
    sector: "THE GOOD LIFE",
    entree: "Nutrition and fuel for producers."
  },
  {
    id: "/SPORTS/",
    tagline: "Athletic Talk",
    sector: "THE GOOD LIFE",
    entree: "Competitive sports talk and physical games."
  },
  {
    id: "/PATCHOULI/",
    tagline: "Off-Grid Living",
    sector: "THE GOOD LIFE",
    entree: "Alternative Living. Hippy vibes and off-grid strategies."
  },
  {
    id: "/MARQUEE/",
    tagline: "Movies & TV",
    sector: "THE GOOD LIFE",
    entree: "Fandom for Movies, TV, and streaming."
  },
  {
    id: "/ANIME/",
    tagline: "Japanese Media",
    sector: "THE GOOD LIFE",
    entree: "Discussion of Japanese media."
  }
];