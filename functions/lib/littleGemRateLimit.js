"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RATE_LIMIT_RESPONSE = void 0;
exports.consumeHotlineRateLimit = consumeHotlineRateLimit;
const admin = require("firebase-admin");
const DAILY_CALL_CAP = 10;
function todayString() {
    return new Date().toISOString().slice(0, 10);
}
/**
 * consumeHotlineRateLimit
 * Bootstrap rate cap — 10 calls/day per user. Increase this limit as token budget scales.
 * Returns true if this call may proceed (and has been counted against today's cap),
 * false if the user is already at the cap (not counted further — caller returns the
 * warm closing response without any model call).
 */
async function consumeHotlineRateLimit(db, uid) {
    const usageRef = db.doc(`users/${uid}/ai_usage/hotline`);
    const today = todayString();
    return db.runTransaction(async (txn) => {
        const snap = await txn.get(usageRef);
        if (!snap.exists) {
            txn.set(usageRef, { date: today, count: 1 });
            return true;
        }
        const data = snap.data() || {};
        if (data.date !== today) {
            txn.set(usageRef, { date: today, count: 1 });
            return true;
        }
        const count = data.count || 0;
        if (count >= DAILY_CALL_CAP) {
            return false;
        }
        txn.update(usageRef, { count: admin.firestore.FieldValue.increment(1) });
        return true;
    });
}
exports.RATE_LIMIT_RESPONSE = "YOU'VE REACHED YOUR DAILY SUPPORT LIMIT. YOUR TICKETS RESET TOMORROW. FOR GENERAL QUESTIONS, THE OFFICE BOARD IS ALWAYS OPEN.";
//# sourceMappingURL=littleGemRateLimit.js.map