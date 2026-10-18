import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import { CLAN_WEIGHTS, COMMISSIONED, COMMISSIONED_CAP, COMMISSIONED_RATIO, clanSeat, loadSeats } from './clanAuthority';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const BESTOWABLE = ['Mod', 'Admin', 'Sergeant', 'Acolyte']; // Acolyte = strip the clan rank
const MUTE_MS = 30 * 60 * 1000;

function requireArgs(data: any): { clanId: string; targetUid: string } {
  const clanId = String(data?.clanId || '');
  const targetUid = String(data?.targetUid || '');
  if (!clanId || !targetUid) throw new HttpsError('invalid-argument', 'clanId and targetUid are required.');
  return { clanId, targetUid };
}

/**
 * clanBestowRank — a commissioned officer may grant only ranks below their own
 * (King: Admin/Sergeant/Mod; Admin: Mod), never to a peer or superior.
 * 180 Law: Kings + Admins + Mods may not exceed min(180, 2/5 of the roster);
 * Sergeants are exempt (NCO Law). Params: { clanId, targetUid, newRole }
 */
export const clanBestowRank = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  const { clanId, targetUid } = requireArgs(request.data);
  const newRole = String(request.data?.newRole || '');
  if (!BESTOWABLE.includes(newRole)) throw new HttpsError('invalid-argument', 'That rank cannot be bestowed.');
  const db = admin.firestore();
  const { caller, target } = await loadSeats(db, clanId, request.auth.uid, targetUid);

  if (!caller.seat.commissioned) throw new HttpsError('permission-denied', 'Only Kings, Admins and Mods can bestow ranks.');
  if (target.seat.rank === 'King') throw new HttpsError('permission-denied', 'A King\'s rank comes from their crew deed.');
  if (caller.seat.weight <= target.seat.weight) throw new HttpsError('permission-denied', 'You can only change the rank of members below you.');
  const roleWeight = newRole === 'Acolyte' ? 0 : CLAN_WEIGHTS[newRole];
  if (caller.seat.weight <= roleWeight) throw new HttpsError('permission-denied', 'You can only grant ranks below your own.');

  if (newRole === 'Mod' || newRole === 'Admin') {
    const roster = await db.collection('users').where('clan_id', '==', clanId).get();
    const crewIds = Array.from(new Set(roster.docs.map(d => d.data().crew_id).filter(Boolean)));
    const crews = new Map((await Promise.all(crewIds.map(id => db.collection('crews').doc(id).get()))).map(c => [c.id, c.data()]));
    const commissioned = roster.docs.filter(d => d.id !== targetUid
      && COMMISSIONED.includes(clanSeat(d.data(), crews.get(d.data().crew_id), clanId, d.id).rank)).length;
    const cap = Math.min(COMMISSIONED_CAP, Math.floor(roster.size * COMMISSIONED_RATIO));
    if (commissioned >= cap) {
      throw new HttpsError('resource-exhausted', `180 LAW: all ${cap} commissioned seats are filled. Contact the High Council.`);
    }
  }
  await target.ref.update({ clan_role: newRole === 'Acolyte' ? null : newRole });
  return { success: true };
});

/**
 * clanBootMember — commissioned officers only, against members below them.
 * Kings and Sergeants (Iron Backbone) cannot be booted. The boot is recorded
 * so a Sergeant can resurrect the member (clanRestoreMember).
 */
export const clanBootMember = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  const { clanId, targetUid } = requireArgs(request.data);
  const db = admin.firestore();
  const { caller, target } = await loadSeats(db, clanId, request.auth.uid, targetUid);
  if (!caller.seat.commissioned) throw new HttpsError('permission-denied', 'Only Kings, Admins and Mods can boot.');
  if (target.seat.immuneToBoot || caller.seat.weight <= target.seat.weight) {
    throw new HttpsError('permission-denied', 'This member cannot be booted by you.');
  }
  const batch = db.batch();
  batch.update(target.ref, { clan_id: null, clan_role: null });
  batch.set(db.collection('clans').doc(clanId).collection('boots').doc(targetUid), { by: request.auth.uid, at: FieldValue.serverTimestamp() });
  await batch.commit();
  return { success: true };
});

/**
 * clanMuteMember — Knights (the Silence-Bringers) and commissioned officers
 * may mute for 30 minutes. Knights, Bannermen, Sergeants and Kings are
 * mute-immune; officers can't mute peers or superiors.
 */
export const clanMuteMember = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  const { clanId, targetUid } = requireArgs(request.data);
  const db = admin.firestore();
  const { caller, target } = await loadSeats(db, clanId, request.auth.uid, targetUid);
  if (!caller.seat.commissioned && caller.seat.rank !== 'Knight') {
    throw new HttpsError('permission-denied', 'Only Knights and officers can mute.');
  }
  if (target.seat.immuneToMute || caller.seat.weight <= target.seat.weight) {
    throw new HttpsError('permission-denied', 'This member cannot be muted by you.');
  }
  await target.ref.update({ clan_mute_expiry: Date.now() + MUTE_MS });
  return { success: true };
});
