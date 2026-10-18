"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clanDeedAction = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const clanKing_1 = require("./clanKing");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const ACTIONS = ['OFFER', 'ACCEPT', 'SEAL', 'CANCEL'];
/**
 * clanDeedAction — HTTPS Callable (Triple Handshake)
 * Charter: the Alliance Deed moves only between Kings docked in the same clan
 * (anti-flipping — it can never be sold to an outsider).
 *   OFFER  — deed holder nominates a docked King (Letter of Intent)
 *   ACCEPT — that King accepts
 *   SEAL   — holder seals; founder_uid moves atomically, recorded in deed_history
 *   CANCEL — either side withdraws before the seal
 * Params: { clanId: string, action, targetUid? (OFFER only) }
 */
exports.clanDeedAction = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const clanId = String(request.data?.clanId || '');
    const action = String(request.data?.action || '');
    const targetUid = String(request.data?.targetUid || '');
    if (!clanId || !ACTIONS.includes(action)) {
        throw new https_1.HttpsError('invalid-argument', 'clanId and a valid action are required.');
    }
    const db = admin.firestore();
    const uid = request.auth.uid;
    const clanRef = db.collection('clans').doc(clanId);
    return db.runTransaction(async (tx) => {
        const clan = (await tx.get(clanRef)).data();
        if (!clan || clan.status !== 'ACTIVE') {
            throw new https_1.HttpsError('failed-precondition', 'This clan is not active.');
        }
        const offer = clan.deed_offer || null;
        const isHolder = clan.founder_uid === uid;
        if (action === 'OFFER') {
            if (!isHolder)
                throw new https_1.HttpsError('permission-denied', 'Only the deed holder can offer the deed.');
            if (!targetUid || targetUid === uid)
                throw new https_1.HttpsError('invalid-argument', 'Choose another docked King.');
            await (0, clanKing_1.loadKing)(tx, db, targetUid, clanId); // target must be a docked King
            tx.update(clanRef, { deed_offer: { to: targetUid, from: uid, status: 'OFFERED', at: Date.now() } });
            return { status: 'OFFERED' };
        }
        if (!offer)
            throw new https_1.HttpsError('failed-precondition', 'There is no open deed offer.');
        if (action === 'ACCEPT') {
            if (offer.to !== uid || offer.status !== 'OFFERED')
                throw new https_1.HttpsError('permission-denied', 'This offer is not yours to accept.');
            await (0, clanKing_1.loadKing)(tx, db, uid, clanId);
            tx.update(clanRef, { 'deed_offer.status': 'ACCEPTED', 'deed_offer.accepted_at': Date.now() });
            return { status: 'ACCEPTED' };
        }
        if (action === 'SEAL') {
            if (!isHolder || offer.status !== 'ACCEPTED')
                throw new https_1.HttpsError('failed-precondition', 'The successor has not accepted yet.');
            await (0, clanKing_1.loadKing)(tx, db, offer.to, clanId); // still docked at the moment of sealing
            tx.update(clanRef, {
                founder_uid: offer.to,
                deed_offer: null,
                deed_history: firestore_1.FieldValue.arrayUnion({ from: uid, to: offer.to, sealed_at: Date.now() })
            });
            return { status: 'SEALED' };
        }
        // CANCEL
        if (!isHolder && offer.to !== uid)
            throw new https_1.HttpsError('permission-denied', 'Only the holder or nominee can cancel.');
        tx.update(clanRef, { deed_offer: null });
        return { status: 'CANCELLED' };
    });
});
//# sourceMappingURL=clanDeedAction.js.map