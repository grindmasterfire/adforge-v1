// Royalty = every ranked seat: Founder/King, Sergeant, Admin, Mod, Knight,
// Bannerman (weight >= 50), plus the isKnight/isBannerman honour flags that
// can sit on an otherwise-Acolyte profile. Shared by every royalty gate so the
// clan Royalty drum and the crew monthly drum agree on who counts.
const RANK_WEIGHTS: Record<string, number> = {
  Founder: 100, King: 100, Sergeant: 90, Admin: 80, Mod: 70, Knight: 60, Bannerman: 50, Acolyte: 10
};
export const ROYALTY_MIN_WEIGHT = 50;

export function isRoyaltyMember(userData: FirebaseFirestore.DocumentData): boolean {
  if (userData.isKnight || userData.isBannerman || userData.is_bannerman) return true;
  return (RANK_WEIGHTS[userData.role || 'Acolyte'] || 10) >= ROYALTY_MIN_WEIGHT;
}
