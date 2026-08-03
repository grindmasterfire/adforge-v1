/**
 * RaffleResult
 * Canon: Breadloop V2 sealed room outcome. Hash-only.
 * No winner identity is ever exposed publicly.
 * Winning ticket and drum hashes are the cryptographic record.
 */
export interface RaffleResult {
  won: boolean;
  prizeCoins: number;
  potCoins: number;
  vaultCoins: number;
  platformCoins: number;
  winningTicketHash: string;
  drumHash: string;
  seatCount: number;
}
