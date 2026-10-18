"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMMISSIONED_RATIO = exports.COMMISSIONED_CAP = exports.COMMISSIONED = exports.CLAN_WEIGHTS = void 0;
exports.clanSeat = clanSeat;
exports.loadSeats = loadSeats;
const https_1 = require("firebase-functions/v2/https");
// Charter Panel 2/9 weights. Commissioned = King, Admin, Mod (the 180 Law
// counts these). Sergeant is a non-commissioned officer: outranks Admin in the
// immunity matrix but holds no boot/bestow power.
exports.CLAN_WEIGHTS = { King: 100, Sergeant: 90, Admin: 80, Mod: 70, Knight: 60, Bannerman: 50, Member: 10 };
exports.COMMISSIONED = ['King', 'Admin', 'Mod'];
exports.COMMISSIONED_CAP = 180; // absolute ceiling per clan
exports.COMMISSIONED_RATIO = 0.4; // and never more than 2/5 of the roster
/**
 * clanSeat
 * A member's standing inside a clan, from clan data only — crew rank no
 * longer confers clan authority (a crew Mod used to be able to boot anyone).
 * King = Founder of a crew docked in this clan.
 */
function clanSeat(user, crew, clanId, uid) {
    const isKing = user.role === 'Founder' && !!crew && crew.founder_id === uid && crew.clan_id === clanId;
    const rank = isKing ? 'King'
        : user.clan_role === 'Admin' ? 'Admin'
            : user.clan_role === 'Mod' ? 'Mod'
                : user.clan_role === 'Sergeant' || user.role === 'Sergeant' ? 'Sergeant'
                    : user.isKnight ? 'Knight'
                        : user.isBannerman ? 'Bannerman'
                            : 'Member';
    return {
        rank,
        weight: exports.CLAN_WEIGHTS[rank],
        commissioned: exports.COMMISSIONED.includes(rank),
        // Vanguard + Sergeants + Kings can't be silenced; Sergeants + Kings can't be booted
        immuneToMute: ['King', 'Sergeant', 'Knight', 'Bannerman'].includes(rank),
        immuneToBoot: ['King', 'Sergeant'].includes(rank)
    };
}
/** Loads caller + target (both must be in clanId) with their clan seats. */
async function loadSeats(db, clanId, callerUid, targetUid) {
    const [caller, target] = await Promise.all([callerUid, targetUid].map(async (uid) => {
        const ref = db.collection('users').doc(uid);
        const data = (await ref.get()).data();
        if (!data || data.clan_id !== clanId) {
            throw new https_1.HttpsError('permission-denied', 'Both members must belong to this clan.');
        }
        const crew = data.crew_id ? (await db.collection('crews').doc(data.crew_id).get()).data() : undefined;
        return { ref, data, seat: clanSeat(data, crew, clanId, uid) };
    }));
    if (callerUid === targetUid) {
        throw new https_1.HttpsError('invalid-argument', 'You cannot target yourself.');
    }
    return { caller, target };
}
//# sourceMappingURL=clanAuthority.js.map