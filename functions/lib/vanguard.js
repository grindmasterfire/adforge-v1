"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dailyVanguardCalculation = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * Canon daily Vanguard calculation scheduled function.
 * Evaluates both Crew Vanguard (production/power-based) and Clan Vanguard (stake-based).
 * Executes daily at 00:00 UTC, performing atomic writes to assign system ranks.
 * Strict Constraint: Do NOT touch the role string — only write isKnight and isBannerman boolean fields.
 */
exports.dailyVanguardCalculation = (0, scheduler_1.onSchedule)({
    schedule: '0 0 * * *',
    timeZone: 'UTC',
}, async () => {
    const db = admin.firestore();
    const userUpdates = new Map();
    // 1. PROCESS ACTIVE CREWS WITH MORE THAN 2 MEMBERS (PRODUCTION-BASED)
    const crewsSnap = await db.collection('crews')
        .where('status', '==', 'ACTIVE')
        .where('members_count', '>', 2)
        .get();
    for (const crewDoc of crewsSnap.docs) {
        const crewId = crewDoc.id;
        const usersSnap = await db.collection('users').where('crew_id', '==', crewId).get();
        // Filter eligible members (exclude leadership ranks)
        const eligibleUsers = usersSnap.docs
            .map((doc) => ({
            id: doc.id,
            ref: doc.ref,
            power: doc.data().power,
            role: doc.data().role,
        }))
            .filter((u) => {
            const role = u.role || 'Acolyte';
            return !['Founder', 'Sergeant', 'Admin', 'Mod'].includes(role);
        });
        const eligibleCount = eligibleUsers.length;
        if (eligibleCount === 0) {
            continue; // Skip silently if no eligible pool
        }
        // Rank eligible members by power field descending
        eligibleUsers.sort((a, b) => {
            const pA = typeof a.power === 'number' ? a.power : 0;
            const pB = typeof b.power === 'number' ? b.power : 0;
            return pB - pA;
        });
        // Calculate slots (minimum of 1 slot each)
        const knightSlots = Math.max(1, Math.floor(eligibleCount * 0.05));
        const bannermanSlots = Math.max(1, Math.floor(eligibleCount * 0.15));
        for (let i = 0; i < eligibleCount; i++) {
            const u = eligibleUsers[i];
            const isKnight = i < knightSlots;
            const isBannerman = !isKnight && i < (knightSlots + bannermanSlots);
            userUpdates.set(u.id, { isKnight, isBannerman, ref: u.ref });
        }
    }
    // 2. PROCESS ACTIVE CLANS (STAKE-BASED)
    const clansSnap = await db.collection('clans')
        .where('status', '==', 'ACTIVE')
        .get();
    for (const clanDoc of clansSnap.docs) {
        const clanId = clanDoc.id;
        const usersSnap = await db.collection('users').where('clan_id', '==', clanId).get();
        // Filter eligible members (exclude leadership ranks)
        const eligibleUsers = usersSnap.docs
            .map((doc) => ({
            id: doc.id,
            ref: doc.ref,
            stake_points: doc.data().stake_points,
            role: doc.data().role,
        }))
            .filter((u) => {
            const role = u.role || 'Acolyte';
            return !['Founder', 'Sergeant', 'Admin', 'Mod'].includes(role);
        });
        const eligibleCount = eligibleUsers.length;
        if (eligibleCount === 0) {
            continue; // Skip silently if no eligible pool
        }
        // Rank eligible members by stake_points field descending
        eligibleUsers.sort((a, b) => {
            const sA = typeof a.stake_points === 'number' ? a.stake_points : 0;
            const sB = typeof b.stake_points === 'number' ? b.stake_points : 0;
            return sB - sA;
        });
        // Calculate slots
        const knightSlots = Math.max(1, Math.floor(eligibleCount * 0.05));
        const bannermanSlots = Math.max(1, Math.floor(eligibleCount * 0.15));
        for (let i = 0; i < eligibleCount; i++) {
            const u = eligibleUsers[i];
            const isKnight = i < knightSlots;
            const isBannerman = !isKnight && i < (knightSlots + bannermanSlots);
            const existing = userUpdates.get(u.id);
            if (existing) {
                // Union policy: highest rank attained takes precedence
                const combinedKnight = existing.isKnight || isKnight;
                const combinedBannerman = (existing.isBannerman || isBannerman) && !combinedKnight;
                userUpdates.set(u.id, {
                    isKnight: combinedKnight,
                    isBannerman: combinedBannerman,
                    ref: u.ref
                });
            }
            else {
                userUpdates.set(u.id, { isKnight, isBannerman, ref: u.ref });
            }
        }
    }
    // 3. ATOMICALLY BATCH WRITE THE SETTLED USER ROLES
    let batch = db.batch();
    let counter = 0;
    for (const status of userUpdates.values()) {
        batch.update(status.ref, {
            isKnight: status.isKnight,
            isBannerman: status.isBannerman,
        });
        counter++;
        // Commit when batch is full (500 maximum, safe boundary at 400)
        if (counter >= 400) {
            await batch.commit();
            batch = db.batch();
            counter = 0;
        }
    }
    if (counter > 0) {
        await batch.commit();
    }
    console.log(`[ VANGUARD_CALCULATION_COMPLETE | UPDATED ${userUpdates.size} USERS ]`);
});
//# sourceMappingURL=vanguard.js.map