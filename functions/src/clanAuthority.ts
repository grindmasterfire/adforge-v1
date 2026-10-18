import { HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

// Charter Panel 2/9 weights. Commissioned = King, Admin, Mod (the 180 Law
// counts these). Sergeant is a non-commissioned officer: outranks Admin in the
// immunity matrix but holds no boot/bestow power.
export const CLAN_WEIGHTS: Record<string, number> = { King: 100, Sergeant: 90, Admin: 80, Mod: 70, Knight: 60, Bannerman: 50, Member: 10 };
export const COMMISSIONED = ['King', 'Admin', 'Mod'];
export const COMMISSIONED_CAP = 180;      // absolute ceiling per clan
export const COMMISSIONED_RATIO = 0.4;    // and never more than 2/5 of the roster

export interface ClanSeat { rank: string; weight: number; commissioned: boolean; immuneToMute: boolean; immuneToBoot: boolean }

/**
 * clanSeat
 * A member's standing inside a clan, from clan data only — crew rank no
 * longer confers clan authority (a crew Mod used to be able to boot anyone).
 * King = Founder of a crew docked in this clan.
 */
export function clanSeat(user: FirebaseFirestore.DocumentData, crew: FirebaseFirestore.DocumentData | undefined, clanId: string, uid: string): ClanSeat {
  const isKing = user.role === 'Founder' && !!crew && crew.founder_id === uid && crew.clan_id === clanId;
  const rank = isKing ? 'King'
    : user.clan_role === 'Admin' ? 'Admin'
    : user.clan_role === 'Mod' ? 'Mod'
    : user.clan_role === 'Sergeant' || user.role === 'Sergeant' ? 'Sergeant'
    : user.isKnight ? 'Knight'
    : user.isBannerman ? 'Bannerman'
    : 'Member';
  return {
    rank,
    weight: CLAN_WEIGHTS[rank],
    commissioned: COMMISSIONED.includes(rank),
    // Vanguard + Sergeants + Kings can't be silenced; Sergeants + Kings can't be booted
    immuneToMute: ['King', 'Sergeant', 'Knight', 'Bannerman'].includes(rank),
    immuneToBoot: ['King', 'Sergeant'].includes(rank)
  };
}

/** Loads caller + target (both must be in clanId) with their clan seats. */
export async function loadSeats(db: admin.firestore.Firestore, clanId: string, callerUid: string, targetUid: string) {
  const [caller, target] = await Promise.all([callerUid, targetUid].map(async (uid) => {
    const ref = db.collection('users').doc(uid);
    const data = (await ref.get()).data();
    if (!data || data.clan_id !== clanId) {
      throw new HttpsError('permission-denied', 'Both members must belong to this clan.');
    }
    const crew = data.crew_id ? (await db.collection('crews').doc(data.crew_id).get()).data() : undefined;
    return { ref, data, seat: clanSeat(data, crew, clanId, uid) };
  }));
  if (callerUid === targetUid) {
    throw new HttpsError('invalid-argument', 'You cannot target yourself.');
  }
  return { caller, target };
}
