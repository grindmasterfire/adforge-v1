"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateForensicSerial = generateForensicSerial;
exports.writeForensicLog = writeForensicLog;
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
async function writeForensicLog(db, uid, messageContent, triggerCategory, triggerPhraseCategory) {
    const messageHash = (0, crypto_1.createHash)('sha256').update(messageContent).digest('hex');
    await db.collection('gembot_forensic_log').add({
        uid,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        forensic_serial: generateForensicSerial(),
        trigger_category: triggerCategory,
        trigger_phrase_category: triggerPhraseCategory,
        message_hash: messageHash,
        surface: 'HOTLINE'
    });
}
//# sourceMappingURL=littleGemForensics.js.map