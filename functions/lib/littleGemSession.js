"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeHotlineSession = void 0;
exports.getOrCreateActiveSession = getOrCreateActiveSession;
exports.writeSessionMessage = writeSessionMessage;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// UTC calendar-day string — matches breadloopConfirm.ts's session_date convention.
function dayString(date) {
    return date.toISOString().split('T')[0];
}
function toDate(ts) {
    return ts?.toDate ? ts.toDate() : new Date(ts);
}
/**
 * getOrCreateActiveSession
 * Purpose: Session-scoped hotline architecture — a session is reused for the
 * full UTC calendar day. Finds the most recent session for this uid:
 *   - ACTIVE and opened today -> reuse it.
 *   - ACTIVE but opened before today -> close it, create today's fresh session.
 *   - CLOSED, or none exist -> create today's fresh session.
 * On a user's very first session ever (no hotline_sessions docs at all), also
 * writes a one-time migration note into the legacy flat hotline_messages
 * collection explaining the schema change (lazy, per-user, written once).
 * Server-authoritative — the client independently pre-closes stale sessions
 * on mount for display freshness, but this is what actually decides where a
 * given message lands, regardless of client behavior.
 */
async function getOrCreateActiveSession(db, uid) {
    const sessionsRef = db.collection(`users/${uid}/hotline_sessions`);
    const recentSnap = await sessionsRef.orderBy('opened_at', 'desc').limit(1).get();
    const today = dayString(new Date());
    if (!recentSnap.empty) {
        const mostRecent = recentSnap.docs[0];
        const data = mostRecent.data();
        if (data.status === 'ACTIVE') {
            if (dayString(toDate(data.opened_at)) === today) {
                return { sessionRef: mostRecent.ref, isNewSession: false };
            }
            // Stale — rolled over from a previous day, close it before creating today's.
            await mostRecent.ref.update({
                status: 'CLOSED',
                closed_at: admin.firestore.FieldValue.serverTimestamp()
            });
        }
        const newRef = sessionsRef.doc();
        await newRef.set({
            opened_at: admin.firestore.FieldValue.serverTimestamp(),
            closed_at: null,
            status: 'ACTIVE',
            message_count: 0,
            first_user_message: ''
        });
        return { sessionRef: newRef, isNewSession: true };
    }
    // No sessions ever existed for this uid — first time on the new schema.
    const newRef = sessionsRef.doc();
    await newRef.set({
        opened_at: admin.firestore.FieldValue.serverTimestamp(),
        closed_at: null,
        status: 'ACTIVE',
        message_count: 0,
        first_user_message: ''
    });
    await db.doc(`users/${uid}/hotline_messages/MIGRATION_NOTE`).set({
        note: 'Hotline conversations moved to users/{uid}/hotline_sessions/{sessionId}/messages. ' +
            'This collection is retained as a read-only historical archive and is no longer written to.',
        migrated_at: admin.firestore.FieldValue.serverTimestamp()
    });
    return { sessionRef: newRef, isNewSession: true };
}
/**
 * writeSessionMessage
 * Purpose: Atomic message write + session counter update — a message document
 * and its parent session's message_count/first_user_message are always
 * committed together, never independently (avoids a message existing with a
 * stale counter, or vice versa, on partial failure).
 */
async function writeSessionMessage(db, sessionRef, sender, text, read, isFirstMessage = false) {
    const msgRef = sessionRef.collection('messages').doc();
    const batch = db.batch();
    batch.set(msgRef, {
        sender,
        text,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        read
    });
    const sessionUpdate = {
        message_count: admin.firestore.FieldValue.increment(1)
    };
    if (isFirstMessage) {
        sessionUpdate.first_user_message = text;
    }
    batch.update(sessionRef, sessionUpdate);
    await batch.commit();
}
/**
 * closeHotlineSession — HTTPS Callable Function
 * Purpose: Client-triggered close for a session it has detected (via its own
 * live listener) as stale — opened on a previous UTC calendar day. Not relied
 * on as the sole close mechanism: getOrCreateActiveSession re-applies the same
 * day-boundary check server-side on next send regardless of whether this fires.
 * Params: { sessionId: string }
 */
exports.closeHotlineSession = (0, https_1.onCall)(async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'The caller is not authenticated.');
    }
    const uid = request.auth.uid;
    const { sessionId } = request.data || {};
    if (!sessionId) {
        throw new https_1.HttpsError('invalid-argument', 'Missing required parameter [sessionId].');
    }
    const db = admin.firestore();
    const sessionRef = db.doc(`users/${uid}/hotline_sessions/${sessionId}`);
    const snap = await sessionRef.get();
    if (!snap.exists) {
        throw new https_1.HttpsError('not-found', 'Session does not exist.');
    }
    await sessionRef.update({
        status: 'CLOSED',
        closed_at: admin.firestore.FieldValue.serverTimestamp()
    });
    return { success: true };
});
//# sourceMappingURL=littleGemSession.js.map