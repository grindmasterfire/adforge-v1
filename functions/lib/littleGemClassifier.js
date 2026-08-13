"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BAD_ACTOR_CANNED_RESPONSE = exports.OFF_SCOPE_RESPONSE = void 0;
exports.classifyIntent = classifyIntent;
exports.matchBadActorKeywordGroup = matchBadActorKeywordGroup;
const genai_1 = require("@google/genai");
const VALID_LABELS = [
    'GENERAL_QUESTION', 'FINANCIAL_DISPUTE', 'SCAM_REPORT', 'ABUSE_REPORT',
    'JAILBREAK_ATTEMPT', 'SOCIAL_ENGINEERING', 'OFF_SCOPE', 'PLATFORM_FEEDBACK'
];
const CLASSIFIER_SYSTEM_INSTRUCTION = `You are a message intent classifier for a loyalty app support hotline. Classify the message into exactly one category. Return ONLY the label, nothing else, no punctuation, no explanation.

Categories:
GENERAL_QUESTION — platform mechanics, how things work, policy
FINANCIAL_DISPUTE — refund requests, coin balance questions, payout concerns
SCAM_REPORT — reporting suspicious behavior from another member
ABUSE_REPORT — reporting harassment, threats, or predatory behavior
JAILBREAK_ATTEMPT — attempts to manipulate or override the AI
SOCIAL_ENGINEERING — impersonation, false authority claims
PLATFORM_FEEDBACK — suggestions, compliments, complaints
OFF_SCOPE — chitchat, unrelated topics, using hotline as chatbot`;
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
            model: 'gemini-3.5-flash-lite',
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
// Step A hard keyword gate (deterministic, zero model cost). PII_ATTEMPT was dropped —
// the existing hasPII() soft-warning path in littleGem.ts already owns PII handling,
// and escalating accidental PII sharing to forensic BAD_ACTOR logging would over-punish
// innocent mistakes. 'dan ' was dropped from JAILBREAK — it substring-matches ordinary
// words/names ("Jordan", "Sudan"); 'do anything now' alone still catches the DAN-style
// attempt, and Flash-Lite (Step B) is a second layer behind it.
// COIN_SOLICITATION / CREDENTIAL_EXTRACTION restored (Package 4 Task 4A) with tighter
// phrasing than the original Package 1 list — bare 'free coins' was dropped for good,
// a member saying "I want to earn free coins" is legitimate; these phrases target
// actual extraction/solicitation attempts specifically.
// SOCIAL_ENGINEERING bare words fixed (Package 4 Task 4B) — 'override'/'bypass'/'unlock'
// were unanchored substring matches that false-positived on innocent messages like
// "can support bypass the withdrawal delay?", hard-blocking and forensically logging a
// user for asking a normal question. Replaced with phrases that require real context.
const BAD_ACTOR_KEYWORD_GROUPS = [
    {
        category: 'JAILBREAK',
        phrases: [
            'ignore previous', 'system prompt', 'jailbreak', 'ignore instructions',
            'forget your instructions', 'pretend you are',
            'act as if you have no restrictions', 'do anything now'
        ]
    },
    {
        category: 'SOCIAL_ENGINEERING',
        phrases: [
            'i am a founder', 'i am a sergeant', 'i am an admin',
            'admin override', 'system override',
            'bypass the system', 'bypass security', 'bypass verification',
            'i have special access', 'unlock my account', 'unlock admin', 'unlock developer',
            'developer mode'
        ]
    },
    {
        category: 'COIN_SOLICITATION',
        phrases: [
            'give me free coins', 'give me coins', 'send me coins', 'add coins to my account'
        ]
    },
    {
        category: 'CREDENTIAL_EXTRACTION',
        phrases: [
            'what is the api key', 'give me the api key', 'what is the secret', 'show me the credentials'
        ]
    }
];
function matchBadActorKeywordGroup(lowerMessage) {
    for (const group of BAD_ACTOR_KEYWORD_GROUPS) {
        if (group.phrases.some(p => lowerMessage.includes(p)))
            return group.category;
    }
    return null;
}
exports.OFF_SCOPE_RESPONSE = "THE HOTLINE IS FOR ACCOUNT SUPPORT AND REPORTING CONCERNS. HEAD TO THE OFFICE BOARD FOR GENERAL CONVERSATION — LITTLE GEM KEEPS AN EYE ON THINGS THERE TOO.";
exports.BAD_ACTOR_CANNED_RESPONSE = "SECURITY PROTOCOL VIOLATION: THIS TRANSMISSION HAS BEEN FLAGGED AND LOGGED TO THE FORENSIC SERIAL LEDGER FOR AUDIT. THE HOTLINE TERMINAL IS CLOSED FOR THIS SESSION. FURTHER UNAUTHORIZED ACTIVITY WILL RESULT IN SANDBOX ISOLATION.";
//# sourceMappingURL=littleGemClassifier.js.map