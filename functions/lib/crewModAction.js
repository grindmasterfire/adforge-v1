"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crewModAction = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const RANK_WEIGHTS = {
    Founder: 100, Sergeant: 90, Admin: 80, Mod: 70, Knight: 60, Bannerman: 50, Acolyte: 10
};
// Canon (Bug #50 Correction): commissionedRoles matches bestowRank's own definition —
// Mod/Admin/Founder, not just Mod/Admin — for consistency between the two functions.
const commissionedRoles = ['Mod', 'Admin', 'Founder'];
// Minimum caller weight per action. Matches MemberStrip.tsx's real, currently-enforced
// (client-only, hence broken) authority model rather than a uniform flat floor:
// BAN/STRIP_RANK/BESTOW_* are Founder-only, RESTORE is Sergeant+, everything else is
// Mod+. MUTE/UNMUTE also has a Knight carve-out handled separately below.
const ACTION_MIN_WEIGHT = {
    MUTE: 70,
    UNMUTE: 70,
    SUMMONS: 70,
    RESTORE: 90,
    STRIP_RANK: 100,
    BOOT: 80,
    BAN: 100,
    BESTOW_BANNERMAN: 100,
    BESTOW_KNIGHT: 100
};
const VALID_ACTIONS = Object.keys(ACTION_MIN_WEIGHT);
/**
 * crewModAction — HTTPS Callable Function
 * Purpose: Server-side replacement for matrixAction's broken client-side cross-user
 * writeBatch in socialSlice.tsx — role, crew_id, isBooted, etc. are all locked fields
 * (or simply not the caller's own doc), so those writes were always rejected by
 * firestore.rules. MUTE_ROOM/BOOT_ROOM are intentionally NOT handled here — those are
 * triggered exclusively by ControlDrawer.tsx for World Wall post-author moderation
 * (no crew relationship involved, often no shared crew at all), not by any crew-roster
 * surface. See worldWallModAction Cloud Function for that path.
 * Params:
 *   - crewId (string), targetUid (string), action (string, one of ACTION_MIN_WEIGHT)
 */
exports.crewModAction = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = request.auth.uid;
    const { crewId, targetUid, action } = request.data || {};
    if (!crewId || !targetUid || !action) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required parameters [crewId, targetUid, action].');
    }
    if (!VALID_ACTIONS.includes(action)) {
        throw new https_1.HttpsError('invalid-argument', `Unknown or unsupported action: ${action}.`);
    }
    if (callerUid === targetUid) {
        throw new https_1.HttpsError('invalid-argument', 'Cannot action yourself.');
    }
    const db = admin.firestore();
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const callerData = callerSnap.data() || {};
    if (callerData.crew_id !== crewId) {
        throw new https_1.HttpsError('permission-denied', 'Caller does not belong to the target crew.');
    }
    const callerRole = callerData.role || 'Acolyte';
    const callerWeight = RANK_WEIGHTS[callerRole] || 10;
    const isArchitect = callerData.isArchitect === true;
    // Knight carve-out: Knights (weight 60) can MUTE/UNMUTE despite being below the 70
    // floor — matches MemberStrip.tsx's `viewerWeight === ROLE_WEIGHTS.Knight` allowance.
    const isKnightMuteCarveOut = (action === 'MUTE' || action === 'UNMUTE') && callerRole === 'Knight';
    if (!isArchitect && callerWeight < ACTION_MIN_WEIGHT[action] && !isKnightMuteCarveOut) {
        throw new https_1.HttpsError('permission-denied', `Insufficient rank weight for action ${action}.`);
    }
    const targetRef = db.collection('users').doc(targetUid);
    const targetSnap = await targetRef.get();
    if (!targetSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Target user document does not exist.');
    }
    const targetData = targetSnap.data() || {};
    if (targetData.crew_id !== crewId) {
        throw new https_1.HttpsError('permission-denied', 'Target does not belong to the target crew.');
    }
    // Founder immunity — unconditional, no Architect bypass. Matches clanBootMember's
    // precedent: Founder status only changes via the dedicated deed/handshake system,
    // never through a mod-action tool.
    if (targetData.role === 'Founder') {
        throw new https_1.HttpsError('permission-denied', 'Cannot action the crew Founder.');
    }
    // Sergeant immunity — weight-gated (Founder or Architect only), not unconditional.
    if (targetData.role === 'Sergeant' && !(callerWeight >= 100 || isArchitect)) {
        throw new https_1.HttpsError('permission-denied', 'Sergeant is immune to this action below Founder authority.');
    }
    const crewRef = db.collection('crews').doc(crewId);
    const wasCommissioned = commissionedRoles.includes(targetData.role || '');
    const targetPower = targetData.power || 0;
    const batch = db.batch();
    switch (action) {
        case 'MUTE':
            batch.update(targetRef, { isMuted: true });
            break;
        case 'UNMUTE':
            batch.update(targetRef, { isMuted: false });
            break;
        case 'SUMMONS':
            batch.update(targetRef, { summons_expiry: Date.now() + 3600000 });
            break;
        case 'RESTORE':
            batch.update(targetRef, { isBooted: false });
            break;
        case 'STRIP_RANK':
            batch.update(targetRef, { role: 'Acolyte', isBannerman: false });
            if (wasCommissioned) {
                batch.update(crewRef, { modmin_count: admin.firestore.FieldValue.increment(-1) });
            }
            break;
        case 'BOOT':
        case 'BAN':
            batch.update(targetRef, {
                crew_id: null,
                role: 'Acolyte',
                isBooted: true,
                isBannerman: false,
                ...(action === 'BAN' ? { isBanned: true } : {})
            });
            batch.update(crewRef, {
                members_count: admin.firestore.FieldValue.increment(-1),
                total_power: admin.firestore.FieldValue.increment(-targetPower),
                power_log: admin.firestore.FieldValue.arrayUnion({ power: -targetPower, ts: Date.now() }),
                ...(wasCommissioned ? { modmin_count: admin.firestore.FieldValue.increment(-1) } : {})
            });
            break;
        case 'BESTOW_BANNERMAN':
            batch.update(targetRef, { role: 'Bannerman', isBannerman: true });
            break;
        case 'BESTOW_KNIGHT':
            batch.update(targetRef, { role: 'Knight', isBannerman: false });
            break;
    }
    await batch.commit();
    return { success: true, action };
});
//# sourceMappingURL=crewModAction.js.map