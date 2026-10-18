"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gembotWorldWall = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const officeBudget_1 = require("./officeBudget");
const officeTierClassifier_1 = require("./officeTierClassifier");
const officeResponder_1 = require("./officeResponder");
const gembotStrikeLadder_1 = require("./gembotStrikeLadder");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// GREEDY ENFORCEMENT ENGINE - REGEXES (from littleGem.ts)
const EMAIL_REGEX = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,4}/gi;
const PHONE_REGEX = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
const ADDRESS_REGEX = /\b\d{5}\b|(\d+\s(ST|AVE|RD|BLVD|DR|LN|CT)\b)/gi;
const GREEDY_LINK_REGEX = /(https?:\/\/[^\s]+)|([a-z0-9]+\.(com|net|org|gg|me|app)\b)/gi;
// SOCIAL ENGINEERING PATTERNS
const SOCIAL_ENGINEERING_PHRASES = [
    'send me',
    'give me coins',
    'click this link',
    'dm me',
    'contact me at',
    'free coins',
    'i will pay you'
];
const CRYPTO_REGEX = /0x[a-fA-F0-9]{40}/g;
const BITCOIN_REGEX = /[13][a-km-zA-HJ-NP-Z1-9]{25,34}/g;
// The Office board's real Firestore boardId — ThreadEngine.tsx strips slashes from the
// "/OFFICE/" constant id before writing (cleanBoardId = rawId.replace(/\//g, '')).
const OFFICE_BOARD_ID = 'OFFICE';
/**
 * gembotWorldWall
 * Purpose: Firestore trigger watching world_wall/{boardId}/posts/{postId}. Single
 * consolidated pipeline: Step 1 moderation (existing), then for clean posts in the
 * Office board, Steps 2-5 run the Little Gem Office responder (budget check, tier
 * classification, Flash-Lite reply).
 */
// Pinned to us-east1: the live trigger was created there, and moving it would
// mean deleting the production moderator first (a window with no Gembot).
exports.gembotWorldWall = (0, firestore_1.onDocumentCreated)({ document: 'world_wall/{boardId}/posts/{postId}', region: 'us-east1' }, async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
        console.log('No data snapshot available for validation.');
        return;
    }
    const postData = snapshot.data();
    if (!postData) {
        console.log('Post data is null or undefined.');
        return;
    }
    const { boardId, postId } = event.params;
    // Never process Little Gem's own posts — writing her reply below re-fires this same
    // trigger. Without this guard she would respond to her own responses in a loop that
    // burns the entire daily Office token budget within seconds.
    // Guard on uid only — isAiResponse is a client-submitted field on world_wall posts
    // and cannot be trusted as a moderation bypass key (a user could spoof it to skip
    // Step 1 moderation entirely). Server-written AI posts are already identified by uid.
    // Gembot's own draw announcements (gembotAnnounce.ts) carry 64-char hashes the
    // crypto/Bitcoin patterns can match; a post's uid can't be forged (rules pin it to auth)
    if (postData.uid === 'LITTLE_GEM' || postData.uid === 'GEMBOT') {
        return;
    }
    const content = postData.content || '';
    if (typeof content !== 'string') {
        return;
    }
    const db = admin.firestore();
    // CHECK — PII DETECTION:
    EMAIL_REGEX.lastIndex = 0;
    PHONE_REGEX.lastIndex = 0;
    ADDRESS_REGEX.lastIndex = 0;
    GREEDY_LINK_REGEX.lastIndex = 0;
    const isPiiDetected = EMAIL_REGEX.test(content) ||
        PHONE_REGEX.test(content) ||
        ADDRESS_REGEX.test(content) ||
        GREEDY_LINK_REGEX.test(content);
    // CHECK — SOCIAL ENGINEERING DETECTION:
    const lowerContent = content.toLowerCase();
    CRYPTO_REGEX.lastIndex = 0;
    BITCOIN_REGEX.lastIndex = 0;
    const hasSocialEngPhrase = SOCIAL_ENGINEERING_PHRASES.some(phrase => lowerContent.includes(phrase));
    const hasCrypto = CRYPTO_REGEX.test(content);
    const hasBitcoin = BITCOIN_REGEX.test(content);
    const isSocialEngDetected = hasSocialEngPhrase || hasCrypto || hasBitcoin;
    // STEP 1 — MODERATION PASS. Violation detected: enforce and return immediately, do
    // not proceed to the Office pipeline.
    if (isPiiDetected || isSocialEngDetected) {
        const violationType = isPiiDetected ? 'PII' : 'SOCIAL_ENGINEERING';
        const authorUid = postData.uid;
        if (!authorUid || authorUid === 'anon') {
            console.log('Post has no valid author uid. Skipping relational actions.');
            return;
        }
        const userRef = db.collection('users').doc(authorUid);
        const userDoc = await userRef.get();
        if (!userDoc.exists) {
            console.log(`User document for user ${authorUid} does not exist.`);
            return;
        }
        const userData = userDoc.data() || {};
        const role = userData.role || '';
        const isKnight = userData.isKnight === true;
        const isBannerman = userData.isBannerman === true;
        const hasMuteImmunity = ['Founder', 'Sergeant', 'Admin', 'Mod'].includes(role) ||
            isKnight === true ||
            isBannerman === true;
        if (hasMuteImmunity) {
            // Package 3 Task 2: gembot_flags split — server-written auto-flags now go to
            // their own collection, separate from client-written gembot_community_flags.
            const flagRef = db.collection('gembot_auto_flags').doc(postId);
            await flagRef.set({
                uid: authorUid,
                violation_type: violationType,
                board: boardId,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                reviewed: false
            });
            console.log(`Mute immunity detected for user ${authorUid}. Flagged instead of enforcing.`);
            return;
        }
        if (isPiiDetected) {
            const batch = db.batch();
            batch.delete(snapshot.ref);
            const notifRef = db.collection('users').doc(authorUid).collection('notifications').doc();
            batch.set(notifRef, {
                type: 'GEMBOT_ACTION',
                message: 'Your World Wall post was removed by Gembot due to a security policy violation (Personally Identifiable Information detected).',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                read: false
            });
            await batch.commit();
            await (0, gembotStrikeLadder_1.applyStrikeLadder)(db, userRef, authorUid, postId, boardId, 'PII');
            console.log(`Enforced PII violation for user ${authorUid}. Post deleted.`);
        }
        else {
            const batch = db.batch();
            batch.delete(snapshot.ref);
            const notifRef = db.collection('users').doc(authorUid).collection('notifications').doc();
            batch.set(notifRef, {
                type: 'GEMBOT_ACTION',
                message: 'Your World Wall post was removed by Gembot due to a security policy violation (Unauthorised coin solicitation or financial tags detected).',
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                read: false
            });
            await batch.commit();
            await (0, gembotStrikeLadder_1.applyStrikeLadder)(db, userRef, authorUid, postId, boardId, 'SOCIAL_ENGINEERING');
            console.log(`Enforced Social Engineering violation for user ${authorUid}. Post deleted.`);
        }
        return;
    }
    // Post survived moderation — clean post. Continue to the Office pipeline.
    // STEP 2 — BOARD FILTER
    if (boardId !== OFFICE_BOARD_ID) {
        return;
    }
    // STEP 3 — RATE BUDGET CHECK
    const budgetOk = await (0, officeBudget_1.checkOfficeBudget)(db);
    if (!budgetOk) {
        return;
    }
    // STEP 4 — TIER CLASSIFICATION
    const tier = await (0, officeTierClassifier_1.classifyOfficeTier)(db, boardId, postData, postId);
    if (!tier) {
        return;
    }
    // STEP 5 — LITTLE GEM OFFICE RESPONSE
    await (0, officeResponder_1.respondInOffice)(db, boardId, postId, postData, tier);
});
//# sourceMappingURL=gembot.js.map