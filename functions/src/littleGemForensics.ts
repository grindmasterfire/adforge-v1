import * as admin from 'firebase-admin';
import { randomBytes, createHash } from 'crypto';

export type ForensicTriggerCategory = 'KEYWORD_MATCH' | 'JAILBREAK_ATTEMPT' | 'SOCIAL_ENGINEERING';

/**
 * generateForensicSerial
 * No prior serial-generation logic existed for gembot forensic events;
 * this format (timestamp + random suffix) is new, introduced with this log.
 */
export function generateForensicSerial(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = randomBytes(4).toString('hex').toUpperCase();
  return `FGS-${ts}-${rand}`;
}

/**
 * writeForensicLog
 * Forensic log — message hashed for law enforcement audit trail. Raw content never stored per PII policy.
 */
export async function writeForensicLog(
  db: admin.firestore.Firestore,
  uid: string,
  messageContent: string,
  triggerCategory: ForensicTriggerCategory,
  triggerPhraseCategory: string
): Promise<void> {
  const messageHash = createHash('sha256').update(messageContent).digest('hex');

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
