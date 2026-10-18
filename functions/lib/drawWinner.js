"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawWinnerRef = drawWinnerRef;
exports.drawWinnerRecord = drawWinnerRecord;
/**
 * Privacy Canon: drum and window docs are readable by members, so they carry
 * only hashes. Who won is kept here, in draw_winners/{collection}_{drumId}
 * (server-only via firestore.rules), for the variance audit and support.
 */
function drawWinnerRef(db, collection, drumId) {
    return db.collection('draw_winners').doc(`${collection}_${drumId}`);
}
function drawWinnerRecord(collection, drumId, uid) {
    return { uid, collection, drum_id: drumId, closed_at: Date.now() };
}
//# sourceMappingURL=drawWinner.js.map