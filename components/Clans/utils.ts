/**
 * Enclave Utility Helpers
 * 
 * Houses shared tactical console calculators such as role hierarchies, weights, 
 * and theme styling rules. These are extracted to maintain modular code structure
 * and strict file length limits.
 */

/**
 * Resolves the canonical weight of a role string to align colors with hierarchy.
 * Weights are aligned per sprint guidelines: Founder/King=100, Sergeant=90,
 * Admin=80, Mod=70, Knight=60, Bannerman=50, Acolyte=10.
 * 
 * @param role The role name string
 * @returns Numeric weight (10 to 100)
 */
export const getCanonicalRoleWeight = (role: string): number => {
  const r = role.toLowerCase().trim();
  if (r.includes('founder') || r.includes('king') || r.includes('architect')) return 100;
  if (r.includes('sergeant')) return 90;
  if (r.includes('admin')) return 80;
  if (r.includes('mod') || r.includes('officer')) return 70;
  if (r.includes('knight')) return 60;
  if (r.includes('bannerman')) return 50;
  return 10; // Default weight for Acolyte or Guest
};

/**
 * Resolves text color based on canonical role weight hierarchy.
 * Ensures the chat signals don't drift out of sync with structural weighting.
 * 
 * @param role The role name string
 * @returns Tailwind text color class
 */
export const getRankColor = (role: string): string => {
  const weight = getCanonicalRoleWeight(role);
  if (weight >= 100) return 'text-[#FFD600]'; // Founder / High King equivalent
  if (weight >= 90) return 'text-yellow-400';   // Sergeant
  if (weight >= 80) return 'text-orange-400';   // Admin
  if (weight >= 70) return 'text-red-400';      // Mod / Officer
  if (weight >= 50) return 'text-zinc-300';     // Knight / Bannerman
  return 'text-white/40';                       // Acolyte / Guest
};
