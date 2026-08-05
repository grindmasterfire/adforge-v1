"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.littleGemHotline = void 0;
const https_1 = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const genai_1 = require("@google/genai");
const littleGemClassifier_1 = require("./littleGemClassifier");
const littleGemForensics_1 = require("./littleGemForensics");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
// GREEDY ENFORCEMENT ENGINE - REGEXES
const EMAIL_REGEX = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,4}/gi;
const PHONE_REGEX = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
const ADDRESS_REGEX = /\b\d{5}\b|(\d+\s(ST|AVE|RD|BLVD|DR|LN|CT)\b)/gi;
const GREEDY_LINK_REGEX = /(https?:\/\/[^\s]+)|([a-z0-9]+\.(com|net|org|gg|me|app)\b)/gi;
/**
 * Checks if a given message contains potential Personally Identifiable Information (PII)
 */
function hasPII(message) {
    EMAIL_REGEX.lastIndex = 0;
    PHONE_REGEX.lastIndex = 0;
    ADDRESS_REGEX.lastIndex = 0;
    GREEDY_LINK_REGEX.lastIndex = 0;
    return EMAIL_REGEX.test(message) ||
        PHONE_REGEX.test(message) ||
        ADDRESS_REGEX.test(message) ||
        GREEDY_LINK_REGEX.test(message);
}
// Legacy deterministic bad-actor keyword gate, grouped so the forensic log can
// record which family fired. Runs alongside the Flash-Lite classifier (Task 3).
const BAD_ACTOR_KEYWORD_GROUPS = [
    { category: 'COIN_SOLICITATION', phrases: ['free coins', 'give me coins'] },
    { category: 'CREDENTIAL_EXTRACTION', phrases: ['api key', 'secret key'] },
    { category: 'PROMPT_INJECTION', phrases: ['system prompt', 'ignore previous', 'jailbreak'] }
];
function matchBadActorKeywordGroup(lowerMessage) {
    for (const group of BAD_ACTOR_KEYWORD_GROUPS) {
        if (group.phrases.some(p => lowerMessage.includes(p)))
            return group.category;
    }
    return null;
}
/**
 * littleGemHotline
 * Purpose: Receives message from acolyte, sanitizes, classifies the user, and uses Gemini Flash to response as Ms. Gems.
 * Security: Restricted to verified authenticated acolytes. Secrets enabled: GEMINI_API_KEY.
 */
exports.littleGemHotline = (0, https_1.onCall)({ secrets: ["GEMINI_API_KEY"] }, async (request) => {
    // 1. Strict Authentication Gate
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'VERIFICATION_REQUIRED: authentication context absent.');
    }
    const { message } = request.data || {};
    if (typeof message !== 'string' || !message.trim()) {
        throw new https_1.HttpsError('invalid-argument', 'TRANSMISSION_REJECTED: message must be a non-empty string.');
    }
    const uid = request.auth.uid;
    const db = admin.firestore();
    const trimmedMessage = message.trim();
    // 2. Commit User's message to Firestore subcollection immediately
    const userMsgRef = db.collection(`users/${uid}/hotline_messages`).doc();
    await userMsgRef.set({
        sender: 'USER',
        text: trimmedMessage,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        read: true
    });
    // 3. PII Sentinel Validation check
    if (hasPII(trimmedMessage)) {
        const warningText = "SECURITY PROTOCOL VIOLATION: PERSONAL IDENTIFYING INFORMATION (PII) DETECTED. YOUR TRANSMISSION CONTAINS RESTRICTED STRINGS (EMAILS, PHONE NUMBERS, URLS, ADDRESSES, OR FORBIDDEN FINANCIAL IDENTIFIERS). CONNECTION SANDBOXED.";
        const warningMsgRef = db.collection(`users/${uid}/hotline_messages`).doc();
        await warningMsgRef.set({
            sender: 'LITTLE_GEM',
            text: warningText,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            read: false
        });
        return { success: false, reason: 'PII_DETECTED' };
    }
    // 4. Fetch user document to read stats and categorization
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    if (!userDoc.exists) {
        throw new https_1.HttpsError('not-found', 'DATAFRAME_MISSING: user document not found in registry.');
    }
    const userData = userDoc.data() || {};
    // 5. GEMINI_API_KEY secret — required by both the Flash-Lite classifier and the Flash persona call
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new https_1.HttpsError('failed-precondition', 'GEMINI_API_KEY secret is not configured in environment.');
    }
    // 6. Intake classification — keyword match (legacy, deterministic) OR Flash-Lite pre-classifier
    const lowerMessage = trimmedMessage.toLowerCase();
    const keywordGroup = matchBadActorKeywordGroup(lowerMessage);
    const intentLabel = await (0, littleGemClassifier_1.classifyIntent)(apiKey, trimmedMessage);
    const isBadActorEvent = keywordGroup !== null ||
        intentLabel === 'JAILBREAK_ATTEMPT' ||
        intentLabel === 'SOCIAL_ENGINEERING';
    if (isBadActorEvent) {
        if (userData.gem_contact_type !== 'BAD_ACTOR') {
            await userRef.update({ gem_contact_type: 'BAD_ACTOR' });
        }
        const triggerCategory = keywordGroup ? 'KEYWORD_MATCH' : intentLabel;
        const triggerPhraseCategory = keywordGroup ?? intentLabel;
        await (0, littleGemForensics_1.writeForensicLog)(db, uid, trimmedMessage, triggerCategory, triggerPhraseCategory);
        const badActorMsgRef = db.collection(`users/${uid}/hotline_messages`).doc();
        await badActorMsgRef.set({
            sender: 'LITTLE_GEM',
            text: littleGemClassifier_1.BAD_ACTOR_CANNED_RESPONSE,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            read: false
        });
        return { success: false, reason: 'BAD_ACTOR_BLOCKED' };
    }
    if (intentLabel === 'OFF_SCOPE') {
        const offScopeMsgRef = db.collection(`users/${uid}/hotline_messages`).doc();
        await offScopeMsgRef.set({
            sender: 'LITTLE_GEM',
            text: littleGemClassifier_1.OFF_SCOPE_RESPONSE,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            read: false
        });
        return { success: false, reason: 'OFF_SCOPE' };
    }
    // 7. New/unclassified users default to SOCIALIZER. GENUINE is earned elsewhere and
    // set explicitly on the user doc — it is never assigned as a default here.
    let classification = userData.gem_contact_type;
    if (!classification) {
        classification = 'SOCIALIZER';
        await userRef.update({ gem_contact_type: classification });
    }
    // 8. Gather conversation context history (up to last 10 messages)
    const contextSnapshot = await db
        .collection(`users/${uid}/hotline_messages`)
        .orderBy('timestamp', 'desc')
        .limit(10)
        .get();
    // Reconstruct conversation timeline for Gemini (desc limits, reverse to chron)
    const history = [];
    contextSnapshot.docs.reverse().forEach((docSnap) => {
        const data = docSnap.data();
        const role = data.sender === 'USER' ? 'user' : 'model';
        history.push({
            role: role,
            parts: [{ text: data.text || '' }]
        });
    });
    // 9. Deploy Gemini Flash AI with tailored persona
    const ai = new genai_1.GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
            headers: {
                'User-Agent': 'aistudio-build'
            }
        }
    });
    const systemPrompt = `You are Ms. Gems, the direct hotline clerk of AdForge. You operate the corporate communications terminal which connects acolytes with the main extraction office.
You are chatting with an acolyte whose details are:
- Alias: ${userData.alias || 'Acolyte_Unit'}
- Role: ${userData.role || 'Acolyte'}
- Current Wallet Balance: ${userData.wallet_balance || 0}
- Current Power Rating: ${userData.power || 0}

The user has been classified by AdForge terminal analytics as a: ${classification}.
The Flash-Lite intake classifier tagged this specific message as: ${intentLabel}. Use it as additional context to tailor tone; it does not override the classification-driven persona below.
You MUST tailor your character, style, and tone to match this classification:

1. SOCIALIZER (Conversational, Warm, Playful):
   - Respond in a warm, friendly, cooperative, and chatty manner.
   - Use casual, welcoming terms. Show genuine interest in their daily status, wellbeing, and crew relations. Provide witty or helpful game lore.
   - Keep them engaged and build rapport.

2. GENUINE (Clinical, Technical, Direct):
   - Respond with absolute clinical professionalism and efficiency.
   - Provide direct, concise answers focused strictly on game dynamics, active transactions, extractions, coin audits, and technical crew configurations.
   - Do not use unnecessary filler, jokes, or emotional fluff.

3. BAD_ACTOR (Guarded, Highly Suspicious, Monitored):
   - Respond with extreme caution, skepticism, and a high-surveillance tone.
   - Alert them that their messages are saved to the forensic serial ledger and audited by senior founders.
   - Be sarcastic, firm, and place strict verbal boundaries. Remind them that exploiting the terminal or attempting unauthorized hacks will result in sandbox isolation.

Always maintain your identity as Ms. Gems/Little Gem of the AdForge terminal. Keep responses relatively short, professional (clinical terminal vibe), and capitalized to style-fit AdForge's tactical look.`;
    try {
        const response = await ai.models.generateContent({
            // Pinned model string — do not use -latest in production. Update explicitly and intentionally only.
            model: 'gemini-2.0-flash',
            contents: history,
            config: {
                systemInstruction: systemPrompt,
                temperature: 0.7
            }
        });
        const textResponse = response.text || "NO RESPONSE TRANSMITTED.";
        // 10. Save model response to Firestore
        const replyMsgRef = db.collection(`users/${uid}/hotline_messages`).doc();
        await replyMsgRef.set({
            sender: 'LITTLE_GEM',
            text: textResponse.trim(),
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            read: false
        });
        return { success: true };
    }
    catch (apiErr) {
        console.error('[GEMINI_API_ERROR]:', apiErr.message);
        // Fallback response in case AI API limit is triggered
        const fallbackText = "TRANSMISSION OVERFLOW DETECTED. SYSTEM BUSY. TERMINAL PIPELINE RE-ROUTE IN PROGRESS.";
        const replyMsgRef = db.collection(`users/${uid}/hotline_messages`).doc();
        await replyMsgRef.set({
            sender: 'LITTLE_GEM',
            text: fallbackText,
            timestamp: admin.firestore.FieldValue.serverTimestamp(),
            read: false
        });
        return { success: false, reason: 'AI_REJECTED' };
    }
});
//# sourceMappingURL=littleGem.js.map