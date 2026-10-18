"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gembotPostRef = gembotPostRef;
exports.gembotPostFields = gembotPostFields;
const firestore_1 = require("firebase-admin/firestore");
// Gembot's draw announcements post to /CULT/ (Raffle Strategy). They used to be
// written as top-level world_wall/{autoId} docs, which no screen reads, so no
// win was ever announced. The board's ThreadEngine reads world_wall/{board}/posts.
const ANNOUNCE_BOARD = 'CULT';
function gembotPostRef(db) {
    return db.collection('world_wall').doc(ANNOUNCE_BOARD).collection('posts').doc();
}
// Post-shaped fields so the announcement renders like any thread entry
function gembotPostFields(content) {
    return {
        hash: 'GEMBOT', mult: 'GEMBOT', content, boardId: ANNOUNCE_BOARD,
        flagCount: 0, isVisible: true, timestamp: firestore_1.FieldValue.serverTimestamp()
    };
}
//# sourceMappingURL=gembotAnnounce.js.map