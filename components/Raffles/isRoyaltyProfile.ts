import { getRoleWeight } from '../../logic/physics';

/**
 * isRoyaltyProfile
 * Display-only mirror of functions/src/royalty.ts: weight 50+ (Bannerman and
 * up) or a Knight/Bannerman honour flag. The server makes the real decision.
 */
export function isRoyaltyProfile(p: { role?: string; isKnight?: boolean; isBannerman?: boolean } | null | undefined): boolean {
  if (!p) return false;
  if (p.isKnight || p.isBannerman) return true;
  return getRoleWeight(p.role || '') >= 50;
}
