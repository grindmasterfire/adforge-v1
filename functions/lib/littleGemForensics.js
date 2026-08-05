"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateForensicSerial = generateForensicSerial;
exports.writeForensicLog = writeForensicLog;
exports.handleBadActorEvent = handleBadActorEvent;
const admin = require("firebase-admin");
const crypto_1 = require("crypto");
/**
 * generateForensicSerial
 * No prior serial-generation logic existed for gembot forensic events;
 * this format (timestamp + random suffix) is new, introduced with this log.
 */
function generateForensicSerial() {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = (0, crypto_1.randomBytes)(4).toString('hex').toUpperCase();
    return `FGS-${ts}-${rand}`;
}
/**
 * writeForensicLog
 * Forensic log — message hashed for law enforcement audit trail. Raw content never stored per PII policy.
 */
async function writeForensicLog(db, uid, messageContent, triggerCategory, triggerPhraseCategory, surface = 'HOTLINE') {
    const messageHash = (0, crypto_1.createHash)('sha256').update(messageContent).digest('hex');
    await db.collection('gembot_forensic_log').add({
        uid,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        forensic_serial: generateForensicSerial(),
        trigger_category: triggerCategory,
        trigger_phrase_category: triggerPhraseCategory,
        message_hash: messageHash,
        surface
    });
}
/**
 * handleBadActorEvent
 * Shared tail for both the keyword gate and Flash-Lite bad-actor routes: flags the user,
 * writes the forensic log, and posts the canned denial. Keeps littleGem.ts to one call
 * per route instead of duplicating this three-step sequence.
 */
async function handleBadActorEvent(db, uid, currentClassification, messageContent, triggerCategory, triggerPhraseCategory, cannedResponseText) {
    if (currentClassification !== 'BAD_ACTOR') {
        await db.collection('users').doc(uid).update({ gem_contact_type: 'BAD_ACTOR' });
    }
    await writeForensicLog(db, uid, messageContent, triggerCategory, triggerPhraseCategory);
    await db.collection(`users/${uid}/hotline_messages`).doc().set({
        sender: 'LITTLE_GEM',
        text: cannedResponseText,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        read: false
    });
}
//# sourceMappingURL=littleGemForensics.js.map