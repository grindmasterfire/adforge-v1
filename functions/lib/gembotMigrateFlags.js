"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gembotMigrateFlags = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * gembotMigrateFlags
 * Purpose: One-time operator-triggered migration marker for the gembot_flags collection
 * split (Package 3 Task 2). Writes gembot_flags/MIGRATION_NOTE documenting the split into
 * gembot_auto_flags and gembot_community_flags, then guards against re-running — calling
 * it again after the marker exists is a no-op.
 * Security: Any authenticated caller may invoke this — it is idempotent and only ever
 * writes one fixed marker document, so there is no meaningful abuse surface.
 */
exports.gembotMigrateFlags = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const db = admin.firestore();
    const noteRef = db.collection('gembot_flags').doc('MIGRATION_NOTE');
    const noteSnap = await noteRef.get();
    if (noteSnap.exists) {
        return { done: true, alreadyMigrated: true };
    }
    await noteRef.set({
        migrated_at: admin.firestore.FieldValue.serverTimestamp(),
        reason: 'Collection split into gembot_auto_flags and gembot_community_flags. See INFRA_NOTES.md.'
    });
    return { done: true, alreadyMigrated: false };
});
//# sourceMappingURL=gembotMigrateFlags.js.map