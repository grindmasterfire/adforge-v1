"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateAlias = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-admin/firestore");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000; // one change per 30 days
// Letters, numbers, _ and - only: no spaces, HTML, emails, phone formatting
const ALIAS_SHAPE = /^[A-Za-z0-9_-]{3,20}$/;
// Names that would let a member pass as the platform or its staff
const RESERVED = ['gembot', 'littlegem', 'little_gem', 'little-gem', 'adforge', 'admin', 'administrator',
    'moderator', 'mod', 'founder', 'system', 'support', 'official', 'staff', 'sentinel', 'architect'];
/**
 * updateAlias — HTTPS Callable Function
 * Server-side gate for the alias: 3-20 letters/numbers/_/-, no reserved or
 * all-digit names (phone numbers), case-insensitive uniqueness and a 30-day
 * cooldown. Uniqueness is claimed in aliases/{lowercase} inside a transaction
 * so two members can't take the same alias at the same moment.
 * Params: { alias: string }
 */
exports.updateAlias = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = request.auth.uid;
    const alias = String(request.data?.alias || '').trim();
    if (!ALIAS_SHAPE.test(alias) || /^\d+$/.test(alias)) {
        throw new https_1.HttpsError('invalid-argument', 'Alias must be 3-20 letters, numbers, _ or -, and not only digits.');
    }
    const aliasLower = alias.toLowerCase();
    if (RESERVED.some(r => aliasLower === r || aliasLower.startsWith('gembot') || aliasLower.startsWith('adforge'))) {
        throw new https_1.HttpsError('invalid-argument', 'That alias is reserved.');
    }
    const db = admin.firestore();
    // Legacy profiles from before aliases/ reservations existed
    const collision = await db.collection('users').where('alias_lower', '==', aliasLower).get();
    if (collision.docs.some(doc => doc.id !== callerUid)) {
        throw new https_1.HttpsError('already-exists', 'That alias is already taken.');
    }
    const callerRef = db.collection('users').doc(callerUid);
    const claimRef = db.collection('aliases').doc(aliasLower);
    await db.runTransaction(async (tx) => {
        const [callerSnap, claimSnap] = await Promise.all([tx.get(callerRef), tx.get(claimRef)]);
        if (!callerSnap.exists) {
            throw new https_1.HttpsError('not-found', 'Caller user document does not exist.');
        }
        if (claimSnap.exists && claimSnap.data()?.uid !== callerUid) {
            throw new https_1.HttpsError('already-exists', 'That alias is already taken.');
        }
        const caller = callerSnap.data() || {};
        const lastMs = caller.alias_updated_at?.toMillis ? caller.alias_updated_at.toMillis() : 0;
        if (lastMs && Date.now() - lastMs < COOLDOWN_MS) {
            throw new https_1.HttpsError('failed-precondition', 'Alias can only be changed once every 30 days.');
        }
        // Release the old claim so the name returns to the pool
        const oldLower = String(caller.alias_lower || '');
        if (oldLower && oldLower !== aliasLower) {
            const oldRef = db.collection('aliases').doc(oldLower);
            const oldSnap = await tx.get(oldRef);
            if (oldSnap.exists && oldSnap.data()?.uid === callerUid)
                tx.delete(oldRef);
        }
        tx.set(claimRef, { uid: callerUid, claimed_at: firestore_1.FieldValue.serverTimestamp() });
        tx.update(callerRef, { alias, alias_lower: aliasLower, alias_updated_at: firestore_1.FieldValue.serverTimestamp() });
    });
    return { success: true };
});
//# sourceMappingURL=updateAlias.js.map