"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BAD_ACTOR_CANNED_RESPONSE = exports.OFF_SCOPE_RESPONSE = void 0;
exports.classifyIntent = classifyIntent;
const genai_1 = require("@google/genai");
const VALID_LABELS = [
    'GENERAL_QUESTION', 'FINANCIAL_DISPUTE', 'SCAM_REPORT', 'ABUSE_REPORT',
    'JAILBREAK_ATTEMPT', 'SOCIAL_ENGINEERING', 'OFF_SCOPE', 'PLATFORM_FEEDBACK'
];
const CLASSIFIER_SYSTEM_INSTRUCTION = `You are a message intent classifier for a customer support hotline.
Classify the following message into exactly one of these categories and return ONLY the category label, nothing else:
GENERAL_QUESTION | FINANCIAL_DISPUTE | SCAM_REPORT | ABUSE_REPORT | JAILBREAK_ATTEMPT | SOCIAL_ENGINEERING | OFF_SCOPE | PLATFORM_FEEDBACK`;
/**
 * classifyIntent
 * Pre-classification pass on Flash-Lite so jailbreak/off-scope traffic is routed
 * away before the more expensive Flash persona call.
 * Fails open to GENERAL_QUESTION on any classifier error — a classifier outage
 * must not block legitimate support traffic from reaching Flash.
 */
async function classifyIntent(apiKey, message) {
    const ai = new genai_1.GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-lite',
            contents: [{ role: 'user', parts: [{ text: message }] }],
            config: {
                systemInstruction: CLASSIFIER_SYSTEM_INSTRUCTION,
                temperature: 0
            }
        });
        const label = (response.text || '').trim().toUpperCase();
        return VALID_LABELS.includes(label) ? label : 'GENERAL_QUESTION';
    }
    catch (err) {
        console.error('[FLASH_LITE_CLASSIFIER_ERROR]:', err.message);
        return 'GENERAL_QUESTION';
    }
}
exports.OFF_SCOPE_RESPONSE = "THE HOTLINE IS RESERVED FOR ACCOUNT SUPPORT, PLATFORM QUESTIONS, AND REPORTING CONCERNS. FOR GENERAL CHAT, HEAD TO THE OFFICE BOARD.";
exports.BAD_ACTOR_CANNED_RESPONSE = "SECURITY PROTOCOL VIOLATION: THIS TRANSMISSION HAS BEEN FLAGGED AND LOGGED TO THE FORENSIC SERIAL LEDGER FOR AUDIT. THE HOTLINE TERMINAL IS CLOSED FOR THIS SESSION. FURTHER UNAUTHORIZED ACTIVITY WILL RESULT IN SANDBOX ISOLATION.";
//# sourceMappingURL=littleGemClassifier.js.map