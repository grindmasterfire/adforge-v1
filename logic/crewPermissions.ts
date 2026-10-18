// Client mirror of the crew rank law in functions/src/crewModAction.ts and
// functions/src/social.ts (bestowRank), so a button only shows when the server
// will accept it. The server stays the authority; this only decides what to draw.
const ROLE_W: Record<string, number> = { Founder: 100, Sergeant: 90, Admin: 80, Mod: 70, Acolyte: 10 };
const ACTION_MIN: Record<string, number> = { MUTE: 70, UNMUTE: 70, SUMMONS: 70, BOOT: 80, RESTORE: 90, STRIP_RANK: 100, BAN: 100 };

// Server weight counts the crew role only; Knight/Bannerman are flags worth nothing
// here except the Knight's mute carve-out
const roleWeight = (role?: string) => ROLE_W[role || 'Acolyte'] || 10;

export function canCrewAction(viewer: { role?: string; isKnight?: boolean }, target: { role?: string }, action: string): boolean {
  const vw = roleWeight(viewer.role);
  const knightMute = (action === 'MUTE' || action === 'UNMUTE') && (viewer.isKnight === true || viewer.role === 'Knight');
  if (vw < (ACTION_MIN[action] ?? 999) && !knightMute) return false;
  if (target.role === 'Founder') return false;
  if (target.role === 'Sergeant' && vw < 100) return false;
  return roleWeight(target.role) < (knightMute ? Math.max(vw, 60) : vw);
}

export function canBestow(viewer: { role?: string }, target: { role?: string }, newRole: string): boolean {
  const vw = roleWeight(viewer.role);
  if (vw < 80 || target.role === newRole) return false;
  if (newRole === 'Sergeant' && viewer.role !== 'Founder') return false;
  return roleWeight(newRole) < vw && roleWeight(target.role) < vw;
}
