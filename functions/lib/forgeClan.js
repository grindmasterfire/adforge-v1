"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.forgeClan = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * forgeClan — HTTPS Callable Function
 * Purpose: A crew Founder founds a clan with their crew as the first member.
 * Gate: 50,000 power + 10,000 per clan previously forged. Power is permanent
 * reputation (MULTIPLIER_JOURNAL_COPY.md: "never gets spent"), so it is a
 * threshold only — nothing is deducted, and no coins are charged.
 * Params: { name: string }
 */
exports.forgeClan = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const name = String(request.data?.name || '').trim().slice(0, 40);
    // Identity fields from the forge lab, length-capped and validated here
    const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
    const hex = (v, dflt) => (typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v) ? v : dflt);
    const identity = {
        motto: clip(request.data?.motto, 80),
        manifesto: clip(request.data?.manifesto, 8000),
        sigil: clip(request.data?.sigil, 400),
        hue1: hex(request.data?.hue1, '#FFD600'),
        hue2: hex(request.data?.hue2, '#D32F2F'),
        jackpot_yield: 0 // so a new clan lists in the registry before the nightly yield job
    };
    if (!name) {
        throw new https_1.HttpsError('invalid-argument', 'A clan name is required.');
    }
    const db = admin.firestore();
    const uid = request.auth.uid;
    const userRef = db.collection('users').doc(uid);
    const clanRef = db.collection('clans').doc();
    await db.runTransaction(async (tx) => {
        const user = (await tx.get(userRef)).data();
        if (!user || user.role !== 'Founder' || !user.crew_id) {
            throw new https_1.HttpsError('permission-denied', 'Only a crew Founder can forge a clan.');
        }
        const crewRef = db.collection('crews').doc(user.crew_id);
        const crew = (await tx.get(crewRef)).data();
        if (!crew || crew.founder_id !== uid) {
            throw new https_1.HttpsError('permission-denied', 'You must hold your crew\'s deed.');
        }
        if (user.clan_id || crew.clan_id) {
            throw new https_1.HttpsError('failed-precondition', 'Your crew is already in a clan.');
        }
        const requiredPower = 50000 + (user.clans_forged_total || 0) * 10000;
        if ((user.power || 0) < requiredPower) {
            throw new https_1.HttpsError('failed-precondition', `INSUFFICIENT_POWER (${user.power || 0}/${requiredPower})`);
        }
        // Every member of the founding crew joins the clan, not just the Founder
        const members = await tx.get(db.collection('users').where('crew_id', '==', user.crew_id));
        tx.set(clanRef, {
            name,
            ...identity,
            founder_uid: uid,
            status: 'ACTIVE',
            member_crews: [user.crew_id],
            activeCrews: 1,
            created_at: admin.firestore.FieldValue.serverTimestamp(),
            council_seats: {}
        });
        tx.update(crewRef, { clan_id: clanRef.id });
        members.docs.forEach(m => tx.update(m.ref, { clan_id: clanRef.id }));
        tx.update(userRef, { clans_forged_total: admin.firestore.FieldValue.increment(1) });
    });
    return { success: true, clanId: clanRef.id };
});
//# sourceMappingURL=forgeClan.js.map