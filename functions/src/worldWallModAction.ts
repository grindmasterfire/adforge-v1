import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const RANK_WEIGHTS: Record<string, number> = {
  Founder: 100, Sergeant: 90, Admin: 80, Mod: 70, Knight: 60, Bannerman: 50, Acolyte: 10
};

// Manual, flat-duration discipline — distinct from gembotStrikeLadder.ts's escalating
// 24h/72h auto-enforcement, which is a separate strike-counter-driven system. This
// matches the "MUTE USER (30M)" label already shown in ControlDrawer.tsx.
const DISCIPLINE_DURATION = 30 * 60 * 1000;

const ACTION_MIN_WEIGHT: Record<string, number> = {
  MUTE_ROOM: 60,
  BOOT_ROOM: 80
};

const VALID_ACTIONS = Object.keys(ACTION_MIN_WEIGHT);

/**
 * worldWallModAction — HTTPS Callable Function
 * Purpose: Server-side backing for MUTE_ROOM/BOOT_ROOM, dispatched from ControlDrawer.tsx
 * for World Wall post-author moderation. No crew relationship involved (targets often
 * share no crew with the caller at all) — user-level only, unlike crewModAction.
 * Params:
 *   - targetUid (string), action ('MUTE_ROOM' | 'BOOT_ROOM')
 */
export const worldWallModAction = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'The caller is not authenticated.');
  }

  const callerUid = request.auth.uid;
  const { targetUid, action } = request.data || {};

  if (!targetUid || !action) {
    throw new HttpsError('invalid-argument', 'Missing required parameters [targetUid, action].');
  }

  if (!VALID_ACTIONS.includes(action)) {
    throw new HttpsError('invalid-argument', `Unknown or unsupported action: ${action}.`);
  }

  if (callerUid === targetUid) {
    throw new HttpsError('invalid-argument', 'Cannot action yourself.');
  }

  const db = admin.firestore();

  const callerRef = db.collection('users').doc(callerUid);
  const callerSnap = await callerRef.get();
  if (!callerSnap.exists) {
    throw new HttpsError('not-found', 'Caller user document does not exist.');
  }
  const callerData = callerSnap.data() || {};

  // Mirrors ControlDrawer.tsx's roleW derivation exactly: base RANK_WEIGHTS lookup,
  // with a Knight/Bannerman carve-out only when that lookup falls through to Acolyte (10).
  let callerWeight = RANK_WEIGHTS[callerData.role || ''] || 10;
  if (callerWeight === 10) {
    if (callerData.isKnight) callerWeight = 60;
    else if (callerData.isBannerman) callerWeight = 50;
  }
  const isArchitect = callerData.isArchitect === true;
  const effectiveCallerWeight = isArchitect ? 100 : callerWeight;

  if (effectiveCallerWeight < ACTION_MIN_WEIGHT[action]) {
    throw new HttpsError('permission-denied', `Insufficient rank weight for action ${action}.`);
  }

  const targetRef = db.collection('users').doc(targetUid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    throw new HttpsError('not-found', 'Target user document does not exist.');
  }
  const targetData = targetSnap.data() || {};

  // Target immunity — mirrors ControlDrawer.tsx's isTargetImmune exactly: Sergeant,
  // Founder, Knight, or Bannerman are immune, with Architect as a universal bypass.
  const isTargetImmune =
    (targetData.role === 'Sergeant' ||
      targetData.role === 'Founder' ||
      targetData.isKnight === true ||
      targetData.isBannerman === true) && !isArchitect;

  if (isTargetImmune) {
    throw new HttpsError('permission-denied', 'Target is immune to this action.');
  }

  const update = action === 'MUTE_ROOM'
    ? { room_mute_expiry: Date.now() + DISCIPLINE_DURATION }
    : { room_boot_expiry: Date.now() + DISCIPLINE_DURATION };

  await targetRef.update(update);

  return { success: true, action };
});
