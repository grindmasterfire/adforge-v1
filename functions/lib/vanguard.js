"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dailyVanguardCalculation = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const stakePoints_1 = require("./stakePoints");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const KNIGHT_SHARE = 0.05;
const BANNERMAN_SHARE = 0.15;
// Leaders already hold a seat; Knight/Bannerman is the rank-and-file's ladder
// (Sprint census rule), so officers never take a Vanguard slot.
const LEADER_ROLES = ['Founder', 'Sergeant', 'Admin', 'Mod'];
/**
 * rankRoster
 * Canon Vanguard Algebra: of a roster, the top 5% of the day's stakeholders
 * are Knights and the next 15% Bannermen (ceil, so a full 450 clan gets 23 and
 * 68). Slots are sized by the whole roster, but only members who actually
 * staked that day can hold one — rank is earned by risk, never by default.
 */
function rankRoster(roster, out) {
    const knightSlots = Math.ceil(roster.length * KNIGHT_SHARE);
    const bannermanSlots = Math.ceil(roster.length * BANNERMAN_SHARE);
    const stakers = roster.filter(m => m.stake > 0).sort((a, b) => b.stake - a.stake);
    stakers.forEach((m, i) => {
        if (i < knightSlots)
            out.set(m.id, { isKnight: true, isBannerman: false, ref: m.ref });
        else if (i < knightSlots + bannermanSlots)
            out.set(m.id, { isKnight: false, isBannerman: true, ref: m.ref });
    });
}
/**
 * dailyVanguardCalculation — 00:00 UTC
 * Ranks the day that just ended. A clan is the census for its members; a crew
 * outside any clan is the census for its own. Everyone not re-ranked loses
 * Knight/Bannerman, so the rank is a 24-hour lease (Ghosts and non-stakers
 * drop out automatically). Only isKnight/isBannerman are written — never role.
 */
exports.dailyVanguardCalculation = (0, scheduler_1.onSchedule)({
    schedule: '0 0 * * *',
    timeZone: 'UTC',
}, async () => {
    const db = admin.firestore();
    const yesterday = (0, stakePoints_1.utcDay)(Date.now()) - 1;
    const ranked = new Map();
    const toMember = (doc) => {
        const d = doc.data();
        const leader = LEADER_ROLES.includes(d.role) || LEADER_ROLES.includes(d.clan_role);
        // Leaders stay in the roster count (slots are sized by everyone) but can't hold a slot
        return { id: doc.id, ref: doc.ref, stake: !leader && d.stake_day === yesterday ? Number(d.stake_points) || 0 : 0 };
    };
    const clansSnap = await db.collection('clans').where('status', '==', 'ACTIVE').get();
    for (const clanDoc of clansSnap.docs) {
        const members = await db.collection('users').where('clan_id', '==', clanDoc.id).get();
        rankRoster(members.docs.map(toMember), ranked);
    }
    const crewsSnap = await db.collection('crews').where('status', '==', 'ACTIVE').get();
    for (const crewDoc of crewsSnap.docs) {
        if (crewDoc.data().clan_id)
            continue; // ranked with its clan
        const members = await db.collection('users').where('crew_id', '==', crewDoc.id).get();
        rankRoster(members.docs.filter(d => !d.data().clan_id).map(toMember), ranked);
    }
    // Strip yesterday's ranks from anyone not re-earned today
    const [knights, bannermen] = await Promise.all([
        db.collection('users').where('isKnight', '==', true).get(),
        db.collection('users').where('isBannerman', '==', true).get()
    ]);
    const writes = new Map(ranked);
    for (const doc of [...knights.docs, ...bannermen.docs]) {
        if (!writes.has(doc.id))
            writes.set(doc.id, { isKnight: false, isBannerman: false, ref: doc.ref });
    }
    let batch = db.batch();
    let count = 0;
    for (const w of writes.values()) {
        batch.update(w.ref, { isKnight: w.isKnight, isBannerman: w.isBannerman });
        if (++count >= 400) {
            await batch.commit();
            batch = db.batch();
            count = 0;
        }
    }
    if (count > 0)
        await batch.commit();
    console.log(`[ VANGUARD_CALCULATION_COMPLETE | RANKED ${ranked.size} | WRITTEN ${writes.size} ]`);
});
//# sourceMappingURL=vanguard.js.map