"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crewDissolutionSweep = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
const clanSever_1 = require("./clanSever");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const CREW_SUBCOLLECTIONS = ['signals', 'enclave_messages', 'enclave_threads', 'applications'];
/**
 * undockFromClan
 * A dissolving crew leaves its clan the same way a King's withdrawal does
 * (clanWithdrawCrew): member_crews/activeCrews drop, its King's ballot is
 * removed, and a clan that had reached 4 crews starts its 168h integrity
 * clock. If the crew's Founder held the Alliance Deed, the deed passes to the
 * King of the longest-docked remaining crew so the clan is never ownerless.
 */
async function undockFromClan(db, crewId, crew) {
    const clanId = crew.clan_id;
    const clanRef = db.collection('clans').doc(clanId);
    const left = await db.runTransaction(async (tx) => {
        const clan = (await tx.get(clanRef)).data();
        if (!clan || clan.status !== 'ACTIVE')
            return -1;
        const order = (clan.member_crews || []).filter((id) => id !== crewId);
        const remaining = await Promise.all(order.map(id => tx.get(db.collection('crews').doc(id))));
        const heirs = remaining.filter(s => s.exists && s.data()?.clan_id === clanId);
        const votes = { ...(clan.dissolution_votes || {}) };
        delete votes[crew.founder_id];
        const deedPasses = clan.founder_uid === crew.founder_id && heirs.length > 0;
        tx.update(clanRef, {
            member_crews: firestore_1.FieldValue.arrayRemove(crewId),
            activeCrews: heirs.length,
            dissolution_votes: votes,
            ...(deedPasses ? {
                founder_uid: heirs[0].data().founder_id,
                deed_offer: null,
                deed_history: firestore_1.FieldValue.arrayUnion({ from: crew.founder_id, to: heirs[0].data().founder_id, sealed_at: Date.now(), reason: 'CREW_DISSOLVED' })
            } : {}),
            ...(clan.reached_quorum && heirs.length < clanSever_1.CLAN_QUORUM && !clan.integrity_warning_at ? { integrity_warning_at: Date.now() } : {})
        });
        return heirs.length;
    });
    if (left === 0)
        await (0, clanSever_1.severClan)(db, clanId, 'DISSOLVED');
}
/**
 * crewDissolutionSweep — hourly
 * Finishes what setCrewDissolution starts: once a DECOMMISSIONING crew's 168h
 * countdown expires (and the Founder didn't abort), every member returns to
 * Lone Acolyte status, the crew leaves its clan, its boards are purged, and
 * the crew is archived as DISSOLVED. Crew monthly drums ride out to their
 * draw — tickets belong to the members who bought them.
 */
exports.crewDissolutionSweep = (0, scheduler_1.onSchedule)('every 60 minutes', async () => {
    const db = admin.firestore();
    const due = await db.collection('crews')
        .where('dissolution_expiry', '<=', admin.firestore.Timestamp.now())
        .get();
    for (const crewDoc of due.docs) {
        const crew = crewDoc.data();
        if (crew.status !== 'DECOMMISSIONING')
            continue;
        if (crew.clan_id)
            await undockFromClan(db, crewDoc.id, crew);
        let batch = db.batch();
        let ops = 0;
        const flush = async () => {
            if (++ops >= 400) {
                await batch.commit();
                batch = db.batch();
                ops = 0;
            }
        };
        const members = await db.collection('users').where('crew_id', '==', crewDoc.id).get();
        for (const m of members.docs) {
            batch.update(m.ref, { crew_id: null, clan_id: null, clan_role: null, role: 'Acolyte' });
            await flush();
        }
        for (const sub of CREW_SUBCOLLECTIONS) {
            const snap = await crewDoc.ref.collection(sub).get();
            for (const d of snap.docs) {
                batch.delete(d.ref);
                await flush();
            }
        }
        batch.update(crewDoc.ref, {
            status: 'DISSOLVED', clan_id: null, members_count: 0, modmin_count: 0,
            dissolution_expiry: null, dissolved_at: firestore_1.FieldValue.serverTimestamp()
        });
        await batch.commit();
        console.log(`[ CREW_DISSOLVED | ${crewDoc.id} | ${members.size} MEMBERS RELEASED ]`);
    }
});
//# sourceMappingURL=crewDissolutionSweep.js.map