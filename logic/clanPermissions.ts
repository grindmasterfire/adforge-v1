// Client mirror of functions/src/clanAuthority.ts + clanGovernance.ts, so clan
// roster buttons only show when the server will accept them.
const W: Record<string, number> = { King: 100, Sergeant: 90, Admin: 80, Mod: 70, Knight: 60, Bannerman: 50, Member: 10 };
type Person = { role?: string; clan_role?: string | null; isKnight?: boolean; isBannerman?: boolean };

// A Founder inside a clan is a King (their crew is docked); crew Admin/Mod confer nothing here
export function clanRank(p: Person): string {
  if (p.role === 'Founder') return 'King';
  if (p.clan_role === 'Admin' || p.clan_role === 'Mod') return p.clan_role;
  if (p.clan_role === 'Sergeant' || p.role === 'Sergeant') return 'Sergeant';
  if (p.isKnight) return 'Knight';
  if (p.isBannerman) return 'Bannerman';
  return 'Member';
}

const commissioned = (r: string) => r === 'King' || r === 'Admin' || r === 'Mod';

export function canClanAction(viewer: Person, target: Person, action: 'BESTOW' | 'BOOT' | 'MUTE' | 'RESTORE', newRole?: string): boolean {
  const v = clanRank(viewer), t = clanRank(target);
  if (action === 'RESTORE') return v === 'King' || v === 'Sergeant';
  if (W[v] <= W[t]) return false;
  if (action === 'BESTOW') return commissioned(v) && t !== 'King' && W[newRole === 'Acolyte' ? 'Member' : (newRole || 'Member')] < W[v];
  if (action === 'BOOT') return commissioned(v) && t !== 'King' && t !== 'Sergeant';
  // MUTE: commissioned or Knight; Kings, Sergeants and the Vanguard are mute-immune
  return (commissioned(v) || v === 'Knight') && !['King', 'Sergeant', 'Knight', 'Bannerman'].includes(t);
}
