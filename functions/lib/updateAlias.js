"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateAlias = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000; // 2592000000
/**
 * updateAlias — HTTPS Callable Function
 * Purpose: Server-side gate for the alias field — case-insensitive uniqueness
 * check and a 30-day change cooldown. Replaces the old raw client updateDoc.
 * Params: { alias: string }
 */
exports.updateAlias = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const callerUid = request.auth.uid;
    const alias = (request.data?.alias || '').trim();
    if (!alias) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required parameter [alias].');
    }
    const aliasLower = alias.toLowerCase();
    const db = admin.firestore();
    // Case-insensitive uniqueness — relies on alias_lower, populated by this
    // function and forceIdentitySolder. Pre-existing users backfill on their
    // first alias change under this path.
    const collision = await db.collection('users').where('alias_lower', '==', aliasLower).get();
    if (collision.docs.some(doc => doc.id !== callerUid)) {
        throw new https_1.HttpsError('already-exists', 'That alias is already taken.');
    }
    const callerRef = db.collection('users').doc(callerUid);
    const callerSnap = await callerRef.get();
    if (!callerSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Caller user document does not exist.');
    }
    const aliasUpdatedAt = callerSnap.data()?.alias_updated_at;
    if (aliasUpdatedAt) {
        const lastMs = aliasUpdatedAt.toMillis ? aliasUpdatedAt.toMillis() : new Date(aliasUpdatedAt).getTime();
        if (Date.now() - lastMs < COOLDOWN_MS) {
            throw new https_1.HttpsError('failed-precondition', 'Alias can only be changed once every 30 days.');
        }
    }
    await callerRef.update({
        alias,
        alias_lower: aliasLower,
        alias_updated_at: admin.firestore.FieldValue.serverTimestamp()
    });
    return { success: true };
});
//# sourceMappingURL=updateAlias.js.map