import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Gembot's draw announcements post to /CULT/ (Raffle Strategy). They used to be
// written as top-level world_wall/{autoId} docs, which no screen reads, so no
// win was ever announced. The board's ThreadEngine reads world_wall/{board}/posts.
const ANNOUNCE_BOARD = 'CULT';

export function gembotPostRef(db: admin.firestore.Firestore) {
  return db.collection('world_wall').doc(ANNOUNCE_BOARD).collection('posts').doc();
}

// Post-shaped fields so the announcement renders like any thread entry
export function gembotPostFields(content: string) {
  return {
    hash: 'GEMBOT', mult: 'GEMBOT', content, boardId: ANNOUNCE_BOARD,
    flagCount: 0, isVisible: true, timestamp: FieldValue.serverTimestamp()
  };
}
