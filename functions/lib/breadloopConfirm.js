"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.confirmBreadloopSeat = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const breadloopUtils_1 = require("./breadloopUtils");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * confirmBreadloopSeat
 * Purpose: Callable function. Validates user eligibility (4-hour
 * cooldown, 6-per-day cap), creates or joins the current
 * breadloop_window, writes a seat document, burns the user's
 * 4-hour clock, and returns the windowId and next window
 * countdown so the client can display the lobby.
 * Params: None (reads caller UID from auth context)
 * Returns: {
 *   windowId: string,
 *   windowEnd: string (ISO),
 *   seatCount: number,
 *   chatRoomId: string
 * }
 * Canon Reference: Breadloop V2 — confirm seat into current
 * 10-minute window. Clock burns regardless of liveness outcome.
 */
exports.confirmBreadloopSeat = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Caller is not authenticated.');
    }
    const uid = request.auth.uid;
    const db = admin.firestore();
    const now = new Date();
    // — Eligibility + reservation in ONE transaction —
    // Checking cooldown/cap and burning them atomically means two concurrent
    // confirms can't both pass and claim two seats (each seat adds platform-funded
    // coins to the pot). Everything below runs only after the reservation commits.
    const userRef = db.collection('users').doc(uid);
    const COOLDOWN_MS = 4 * 60 * 60 * 1000;
    await db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
            throw new https_1.HttpsError('not-found', 'User profile not found.');
        }
        const userData = userSnap.data() || {};
        const lastBreadloopAt = userData.last_breadloop_at;
        if (lastBreadloopAt) {
            const lastMs = lastBreadloopAt.toMillis
                ? lastBreadloopAt.toMillis()
                : new Date(lastBreadloopAt).getTime();
            if (Date.now() < lastMs + COOLDOWN_MS) {
                const nextAvailable = new Date(lastMs + COOLDOWN_MS).toISOString();
                throw new https_1.HttpsError('failed-precondition', `COOLDOWN_ACTIVE — next eligible at ${nextAvailable}`);
            }
        }
        // breadloop_today counts only sessions on breadloop_day (UTC date); a new day
        // starts from 0. Without the day stamp the "daily" cap never reset.
        const todayUtc = new Date().toISOString().slice(0, 10);
        const countToday = userData.breadloop_day === todayUtc ? (userData.breadloop_today || 0) : 0;
        if (countToday >= 6) {
            throw new https_1.HttpsError('failed-precondition', 'DAILY_CAP_REACHED — resets at midnight UTC');
        }
        // Burn the 4-hour clock and count today's session up front
        tx.update(userRef, {
            last_breadloop_at: admin.firestore.FieldValue.serverTimestamp(),
            breadloop_today: countToday + 1,
            breadloop_day: todayUtc
        });
    });
    // — Derive current window ID and timestamps —
    const windowId = (0, breadloopUtils_1.getWindowId)(now);
    const windowStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), Math.floor(now.getUTCMinutes() / 10) * 10));
    const windowEnd = new Date(windowStart.getTime() + 10 * 60 * 1000);
    const windowRef = db.collection('breadloop_windows').doc(windowId);
    const seatRef = windowRef.collection('seats').doc(uid);
    // — Check user not already seated in this window —
    const existingSeat = await seatRef.get();
    if (existingSeat.exists) {
        throw new https_1.HttpsError('already-exists', 'SEAT_ALREADY_CONFIRMED — already in this window.');
    }
    // — Query sequential anonymous chatroom assignment (AOL-style Dynamic Room Splitting) —
    // Fetch all existing chat rooms for the current window to evaluate room occupancy
    const roomsSnap = await db.collection('breadloop_chat')
        .where('window_id', '==', windowId)
        .get();
    let chatRoomId = '';
    const batch = db.batch();
    if (roomsSnap.empty) {
        // Case A: No rooms exist yet. Initialize Room 1 as 'ACTIVE' with 1 member.
        const roomNumber = 1;
        chatRoomId = `${windowId}-ROOM-${roomNumber}`;
        const roomRef = db.collection('breadloop_chat').doc(chatRoomId);
        batch.set(roomRef, {
            window_id: windowId,
            room_number: roomNumber,
            member_count: 1,
            status: 'ACTIVE',
            created_at: admin.firestore.FieldValue.serverTimestamp()
        });
    }
    else {
        const activeRooms = [];
        const fullRooms = [];
        // Classify existing rooms into ACTIVE and FULL
        roomsSnap.forEach(doc => {
            const data = doc.data();
            const rStatus = data.status || (data.member_count >= 100 ? 'FULL' : 'ACTIVE');
            const room = { id: doc.id, ref: doc.ref, ...data, status: rStatus };
            if (rStatus === 'ACTIVE') {
                activeRooms.push(room);
            }
            else {
                fullRooms.push(room);
            }
        });
        if (activeRooms.length > 0) {
            // Case B: Join existing active room with the lowest member count (most room available)
            activeRooms.sort((a, b) => a.member_count - b.member_count);
            const targetRoom = activeRooms[0];
            chatRoomId = targetRoom.id;
            const newCount = targetRoom.member_count + 1;
            if (newCount >= 100) {
                // Hits 100 members limit: transit status to 'FULL'
                batch.update(targetRoom.ref, {
                    member_count: 100,
                    status: 'FULL'
                });
            }
            else {
                // Increment member count by 1 safely
                batch.update(targetRoom.ref, {
                    member_count: admin.firestore.FieldValue.increment(1)
                });
            }
        }
        else if (fullRooms.length > 0) {
            // Case C: All rooms are FULL. Split the fullest first.
            fullRooms.sort((a, b) => b.member_count - a.member_count);
            const fullestRoom = fullRooms[0];
            // Original room drops to 50 members and becomes ACTIVE again
            batch.update(fullestRoom.ref, {
                member_count: 50,
                status: 'ACTIVE'
            });
            // New room welcomes the arriving user, getting 51 members and status ACTIVE
            const newRoomNumber = roomsSnap.size + 1;
            chatRoomId = `${windowId}-ROOM-${newRoomNumber}`;
            const newRoomRef = db.collection('breadloop_chat').doc(chatRoomId);
            batch.set(newRoomRef, {
                window_id: windowId,
                room_number: newRoomNumber,
                member_count: 51,
                status: 'ACTIVE',
                created_at: admin.firestore.FieldValue.serverTimestamp()
            });
        }
    }
    // — Generate session document for this seat —
    const sessionRef = db.collection('breadloop_sessions').doc();
    const sessionId = sessionRef.id;
    const sessionDate = now.toISOString().split('T')[0];
    const seat = await (0, breadloopUtils_1.getSeatEconomics)(db);
    // Create-or-increment in one merge write: two first seats landing together
    // used to both "create" the window, losing one seat's count and pot share.
    const windowSnap = await windowRef.get();
    batch.set(windowRef, {
        window_id: windowId,
        window_start: admin.firestore.Timestamp.fromDate(windowStart),
        window_end: admin.firestore.Timestamp.fromDate(windowEnd),
        status: 'OPEN',
        seat_count: admin.firestore.FieldValue.increment(1),
        // Waterfall 1: members' 90% of net funds the pot; gate-1 accounting
        // rides on the window doc so the split is auditable per window
        pot_coins: admin.firestore.FieldValue.increment(seat.members),
        gross_coins: admin.firestore.FieldValue.increment(seat.gross),
        costs_coins: admin.firestore.FieldValue.increment(seat.costs),
        gate1_platform_coins: admin.firestore.FieldValue.increment(seat.platform),
        ...(windowSnap.exists ? {} : {
            winner_uid: null,
            prize_coins: 0,
            vault_coins: 0,
            platform_coins: 0,
            created_at: admin.firestore.FieldValue.serverTimestamp()
        })
    }, { merge: true });
    // Write seat document
    batch.set(seatRef, {
        uid,
        confirmed_at: admin.firestore.FieldValue.serverTimestamp(),
        liveness_passed: false,
        session_id: sessionId,
        chat_room_id: chatRoomId
    });
    // Write session document
    batch.set(sessionRef, {
        uid,
        window_id: windowId,
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        session_date: sessionDate,
        status: 'PENDING'
    });
    await batch.commit();
    return {
        windowId,
        windowEnd: windowEnd.toISOString(),
        seatCount: (windowSnap.exists
            ? (windowSnap.data()?.seat_count || 0) + 1
            : 1),
        chatRoomId
    };
});
//# sourceMappingURL=breadloopConfirm.js.map