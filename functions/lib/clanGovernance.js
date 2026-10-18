"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanMuteMember = exports.clanBootMember = exports.clanBestowRank = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const clanAuthority_1 = require("./clanAuthority");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const BESTOWABLE = ['Mod', 'Admin', 'Sergeant', 'Acolyte']; // Acolyte = strip the clan rank
const MUTE_MS = 30 * 60 * 1000;
function requireArgs(data) {
    const clanId = String(data?.clanId || '');
    const targetUid = String(data?.targetUid || '');
    if (!clanId || !targetUid)
        throw new https_1.HttpsError('invalid-argument', 'clanId and targetUid are required.');
    return { clanId, targetUid };
}
/**
 * clanBestowRank — a commissioned officer may grant only ranks below their own
 * (King: Admin/Sergeant/Mod; Admin: Mod), never to a peer or superior.
 * 180 Law: Kings + Admins + Mods may not exceed min(180, 2/5 of the roster);
 * Sergeants are exempt (NCO Law). Params: { clanId, targetUid, newRole }
 */
exports.clanBestowRank = (0, https_1.onCall)(async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    const { clanId, targetUid } = requireArgs(request.data);
    const newRole = String(request.data?.newRole || '');
    if (!BESTOWABLE.includes(newRole))
        throw new https_1.HttpsError('invalid-argument', 'That rank cannot be bestowed.');
    const db = admin.firestore();
    const { caller, target } = await (0, clanAuthority_1.loadSeats)(db, clanId, request.auth.uid, targetUid);
    if (!caller.seat.commissioned)
        throw new https_1.HttpsError('permission-denied', 'Only Kings, Admins and Mods can bestow ranks.');
    if (target.seat.rank === 'King')
        throw new https_1.HttpsError('permission-denied', 'A King\'s rank comes from their crew deed.');
    if (caller.seat.weight <= target.seat.weight)
        throw new https_1.HttpsError('permission-denied', 'You can only change the rank of members below you.');
    const roleWeight = newRole === 'Acolyte' ? 0 : clanAuthority_1.CLAN_WEIGHTS[newRole];
    if (caller.seat.weight <= roleWeight)
        throw new https_1.HttpsError('permission-denied', 'You can only grant ranks below your own.');
    if (newRole === 'Mod' || newRole === 'Admin') {
        const roster = await db.collection('users').where('clan_id', '==', clanId).get();
        const crewIds = Array.from(new Set(roster.docs.map(d => d.data().crew_id).filter(Boolean)));
        const crews = new Map((await Promise.all(crewIds.map(id => db.collection('crews').doc(id).get()))).map(c => [c.id, c.data()]));
        const commissioned = roster.docs.filter(d => d.id !== targetUid
            && clanAuthority_1.COMMISSIONED.includes((0, clanAuthority_1.clanSeat)(d.data(), crews.get(d.data().crew_id), clanId, d.id).rank)).length;
        const cap = Math.min(clanAuthority_1.COMMISSIONED_CAP, Math.floor(roster.size * clanAuthority_1.COMMISSIONED_RATIO));
        if (commissioned >= cap) {
            throw new https_1.HttpsError('resource-exhausted', `180 LAW: all ${cap} commissioned seats are filled. Contact the High Council.`);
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
exports.clanBootMember = (0, https_1.onCall)(async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    const { clanId, targetUid } = requireArgs(request.data);
    const db = admin.firestore();
    const { caller, target } = await (0, clanAuthority_1.loadSeats)(db, clanId, request.auth.uid, targetUid);
    if (!caller.seat.commissioned)
        throw new https_1.HttpsError('permission-denied', 'Only Kings, Admins and Mods can boot.');
    if (target.seat.immuneToBoot || caller.seat.weight <= target.seat.weight) {
        throw new https_1.HttpsError('permission-denied', 'This member cannot be booted by you.');
    }
    const batch = db.batch();
    batch.update(target.ref, { clan_id: null, clan_role: null });
    batch.set(db.collection('clans').doc(clanId).collection('boots').doc(targetUid), { by: request.auth.uid, at: firestore_1.FieldValue.serverTimestamp() });
    await batch.commit();
    return { success: true };
});
/**
 * clanMuteMember — Knights (the Silence-Bringers) and commissioned officers
 * may mute for 30 minutes. Knights, Bannermen, Sergeants and Kings are
 * mute-immune; officers can't mute peers or superiors.
 */
exports.clanMuteMember = (0, https_1.onCall)(async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    const { clanId, targetUid } = requireArgs(request.data);
    const db = admin.firestore();
    const { caller, target } = await (0, clanAuthority_1.loadSeats)(db, clanId, request.auth.uid, targetUid);
    if (!caller.seat.commissioned && caller.seat.rank !== 'Knight') {
        throw new https_1.HttpsError('permission-denied', 'Only Knights and officers can mute.');
    }
    if (target.seat.immuneToMute || caller.seat.weight <= target.seat.weight) {
        throw new https_1.HttpsError('permission-denied', 'This member cannot be muted by you.');
    }
    await target.ref.update({ clan_mute_expiry: Date.now() + MUTE_MS });
    return { success: true };
});
//# sourceMappingURL=clanGovernance.js.map