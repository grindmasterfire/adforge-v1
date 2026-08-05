"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkOfficeBudget = checkOfficeBudget;
exports.remainingBudgetFraction = remainingBudgetFraction;
exports.incrementOfficeBudget = incrementOfficeBudget;
const admin = require("firebase-admin");
const DEFAULT_DAILY_TOKEN_CAP = 50000;
function todayString() {
    return new Date().toISOString().slice(0, 10);
}
/**
 * checkOfficeBudget
 * Bootstrap conservative cap — 50000 tokens/day for the Office AI responder (Step 3
 * coarse gate). Read-only; a missing doc or a stale date is treated as full budget
 * available for today.
 */
async function checkOfficeBudget(db) {
    const budgetRef = db.doc('config/little_gem_office_budget');
    const snap = await budgetRef.get();
    if (!snap.exists)
        return true;
    const data = snap.data() || {};
    if (data.date !== todayString())
        return true;
    const dailyCap = typeof data.daily_cap === 'number' ? data.daily_cap : DEFAULT_DAILY_TOKEN_CAP;
    const tokensUsed = data.tokens_used || 0;
    return tokensUsed < dailyCap;
}
/**
 * remainingBudgetFraction
 * Fine-grained budget check (Step 4 tier gating) — SECOND_CLASS needs >20% remaining,
 * THIRD_CLASS needs >60% remaining, per the token priority rule.
 */
async function remainingBudgetFraction(db) {
    const budgetRef = db.doc('config/little_gem_office_budget');
    const snap = await budgetRef.get();
    if (!snap.exists)
        return 1;
    const data = snap.data() || {};
    if (data.date !== todayString())
        return 1;
    const dailyCap = typeof data.daily_cap === 'number' ? data.daily_cap : DEFAULT_DAILY_TOKEN_CAP;
    if (dailyCap <= 0)
        return 0;
    const tokensUsed = data.tokens_used || 0;
    return Math.max(0, 1 - tokensUsed / dailyCap);
}
/**
 * incrementOfficeBudget
 * Atomic token-usage increment — concurrent post triggers could otherwise race on a
 * plain read-then-write and undercount usage, letting spend run past the daily cap.
 */
async function incrementOfficeBudget(db, tokensSpent) {
    const budgetRef = db.doc('config/little_gem_office_budget');
    const today = todayString();
    await db.runTransaction(async (txn) => {
        const snap = await txn.get(budgetRef);
        if (!snap.exists) {
            txn.set(budgetRef, { date: today, tokens_used: tokensSpent, daily_cap: DEFAULT_DAILY_TOKEN_CAP });
            return;
        }
        const data = snap.data() || {};
        if (data.date !== today) {
            txn.set(budgetRef, { date: today, tokens_used: tokensSpent, daily_cap: data.daily_cap || DEFAULT_DAILY_TOKEN_CAP });
            return;
        }
        txn.update(budgetRef, { tokens_used: admin.firestore.FieldValue.increment(tokensSpent) });
    });
}
//# sourceMappingURL=officeBudget.js.map