"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTEGRITY_GRACE_MS = exports.CLAN_QUORUM = void 0;
exports.severClan = severClan;
const firestore_1 = require("firebase-admin/firestore");
exports.CLAN_QUORUM = 4; // charter: a clan is a partnership of 4+ crews
exports.INTEGRITY_GRACE_MS = 168 * 60 * 60 * 1000; // charter: one week to restore the 4th crew
/**
 * severClan
 * Ends a clan: every member and member crew loses its clan_id, the clan's
 * walls/enclave/applications are purged, and the doc is archived (never
 * hard-deleted). Clan drums are untouched — Persistent Stake Law: tickets
 * belong to the UID and ride out to their scheduled draw.
 */
async function severClan(db, clanId, status) {
    const clanRef = db.collection('clans').doc(clanId);
    let batch = db.batch();
    let ops = 0;
    const flush = async () => {
        if (++ops >= 400) {
            await batch.commit();
            batch = db.batch();
            ops = 0;
        }
    };
    const [members, crews] = await Promise.all([
        db.collection('users').where('clan_id', '==', clanId).get(),
        db.collection('crews').where('clan_id', '==', clanId).get()
    ]);
    for (const m of members.docs) {
        batch.update(m.ref, { clan_id: null, clan_role: null });
        await flush();
    }
    // Crews used to keep a stale clan_id, which blocked them from ever joining or forging another clan
    for (const c of crews.docs) {
        batch.update(c.ref, { clan_id: null });
        await flush();
    }
    for (const sub of ['signal', 'wall', 'enclave_messages', 'enclave_threads', 'applications']) {
        const snap = await clanRef.collection(sub).get();
        for (const d of snap.docs) {
            batch.delete(d.ref);
            await flush();
        }
    }
    batch.update(clanRef, {
        status, member_crews: [], activeCrews: 0, dissolution_votes: {}, deed_offer: null,
        ended_at: firestore_1.FieldValue.serverTimestamp()
    });
    await batch.commit();
}
//# sourceMappingURL=clanSever.js.map