import * as admin from 'firebase-admin';
import { randomBytes, createHash } from 'crypto';

export type ForensicTriggerCategory =
  | 'KEYWORD_MATCH'
  | 'JAILBREAK_ATTEMPT'
  | 'SOCIAL_ENGINEERING'
  | 'PII_ESCALATION'
  | 'SE_ESCALATION';

export type ForensicSurface = 'HOTLINE' | 'WORLD_WALL';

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
  triggerPhraseCategory: string,
  surface: ForensicSurface = 'HOTLINE'
): Promise<void> {
  const messageHash = createHash('sha256').update(messageContent).digest('hex');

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
export async function handleBadActorEvent(
  db: admin.firestore.Firestore,
  uid: string,
  currentClassification: string | undefined,
  messageContent: string,
  triggerCategory: ForensicTriggerCategory,
  triggerPhraseCategory: string,
  cannedResponseText: string
): Promise<void> {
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
