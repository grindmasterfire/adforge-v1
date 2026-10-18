import { callFunction } from '../firebase';
import { AcolyteData } from '../../types';
import { calculateMaxBuff, liveStreak } from '../physics';

/**
 * updateAliasAction
 * Purpose: Routes alias changes through the server-side updateAlias Cloud
 * Function (uniqueness + 30-day cooldown gates). Deliberately does NOT catch
 * errors here — WalletAndProfile.tsx needs the rejection to surface a visible
 * UI message, unlike this file's other actions which log-and-swallow.
 */
export async function updateAliasAction(newAlias: string): Promise<void> {
  await callFunction('updateAlias', { alias: newAlias });
}

/**
 * mapUserDocToAcolyte
 * Purpose: Pure mapping from a users/{uid} Firestore doc to AcolyteData.
 * Extracted from identitySlice.tsx's onSnapshot handler to keep that file
 * under the line cap.
 */
export function mapUserDocToAcolyte(uid: string, d: any, crewPower: number): AcolyteData {
  return {
    uid,
    alias: d.alias || 'Acolyte',
    role: d.role || 'Acolyte',
    power: d.power || 0,
    // Same inputs the server banks with: live (non-Ghost) streak and the crew base when docked
    multiplier: calculateMaxBuff(liveStreak(d.streak || 0, d.last_ritual), d.referral_points || 0, crewPower, !!d.crew_id),
    wallet_balance: Math.max(0, Math.floor(d.wallet_balance || 0)), // clamp — negative balance is a backend anomaly, not a valid display state
    escrow_balance: Math.max(0, Math.floor(d.escrow_balance || 0)),
    pending_winnings: Math.max(0, Math.floor(d.pending_winnings || 0)),
    streak: d.streak || 0,
    last_ritual: d.last_ritual || null,
    last_chaos_post: d.last_chaos_post || null,
    crew_id: d.crew_id || null,
    clan_id: d.clan_id || null,
    clan_role: d.clan_role || null,
    referral_count: d.referral_count || 0,
    referral_points: d.referral_points || 0,
    hasWinningCelebration: d.hasWinningCelebration || false,
    crews_forged_total: d.crews_forged_total || 0,
    sum_stakes: d.sum_stakes || 0,
    production_24h: d.production_24h || 0,
    summons_expiry: d.summons_expiry || 0,
    isBooted: d.isBooted || false,
    isBanned: d.isBanned || false,
    isMuted: d.isMuted || false,
    isBannerman: d.isBannerman || false,
    // Count only applies to its own UTC day (server stamps breadloop_day)
    breadloop_today: d.breadloop_day === new Date().toISOString().slice(0, 10) ? (d.breadloop_today || 0) : 0,
    last_breadloop_at: d.last_breadloop_at || null,
    world_wall_signed: d.world_wall_signed || false,
    isKnight: d.isKnight || false,
    is_council: d.is_council || false
  };
}
