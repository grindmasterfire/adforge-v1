"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gembotBClassDiscovery = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const genai_1 = require("@google/genai");
// Initialize admin SDK if not already initialized
if (admin.apps.length === 0) {
    admin.initializeApp();
}
/**
 * gembotBClassDiscovery
 * Purpose: A weekly scheduled Cloud Function that automates the discovery of B-Class reward
 * and cashback platforms. Uses Google Search Grounding with Gemini 3.5 Flash to fetch candidate directories,
 * filters prospective platforms against existing listings to eliminate duplicates, and directly logs up to
 * 10 new outposts to Firestore. Live ratings are subsequently organically curated by users via Community Notes.
 *
 * Schedule: Weekly, every Sunday at 00:00 UTC
 */
exports.gembotBClassDiscovery = (0, scheduler_1.onSchedule)({
    schedule: '0 0 * * 0',
    timeZone: 'UTC',
    secrets: ['GEMINI_API_KEY'],
    timeoutSeconds: 300,
    memory: '256MiB',
}, async () => {
    const db = admin.firestore();
    console.log('[ GEMBOT_DISCOVERY_INIT ] Starting weekly B-Class sponsor discovery crawl...');
    // 1. Fetch existing B-Class outposts to build a local deduplication repository
    let existingNames;
    let existingDomains;
    try {
        const outpostsSnap = await db.collection('b_class_outposts').get();
        existingNames = new Set(outpostsSnap.docs
            .map(doc => doc.data().name?.toLowerCase()?.trim())
            .filter(Boolean));
        existingDomains = new Set(outpostsSnap.docs
            .map(doc => {
            const link = doc.data().link || '';
            try {
                const url = new URL(link);
                return url.hostname.toLowerCase().replace('www.', '');
            }
            catch {
                return '';
            }
        })
            .filter(Boolean));
        console.log(`[ GEMBOT_DISCOVERY_DEDUPLICATOR ] Loaded ${existingNames.size} existing B-Class platforms.`);
    }
    catch (error) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] Failed to fetch existing outposts for deduplication:', error);
        return;
    }
    // 2. Secret Verification and Gemini Setup
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] GEMINI_API_KEY secret is not present in environment.');
        return;
    }
    const ai = new genai_1.GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
            headers: {
                'User-Agent': 'aistudio-build'
            }
        }
    });
    // Describe the exclude list to feed directly into the model context
    const excludeListString = existingNames.size > 0
        ? Array.from(existingNames).join(', ')
        : 'None';
    const prompt = `Perform a web search to discover legitimate external reward, survey, cashback, or gaming-payout platforms.
We want to list high-quality global platforms (or rising legitimate websites) similar in spirit to Rakuten, Swagbucks, Survey Junkie, Fetch Rewards, or UpRewards.
These platforms are categorized as SEO discovery index nodes for reward-earning users.

EXCLUDE the following platforms as they are already cataloged on AdForge: [${excludeListString}]. Do NOT recommend any variations or domains matching these.

Find up to 15 reward-earning candidate platforms. Return a structured list with the name, the category, and the direct, official official landing/home page HTTPS URL link.`;
    // 3. Query Gemini with Google Search tool enabled and JSON output schema enforced
    let responseText = '';
    try {
        const result = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: prompt,
            config: {
                // Sprint 14: tools must be nested inside config in @google/genai SDK v1.52.0
                tools: [{ googleSearch: {} }],
                responseMimeType: 'application/json',
                responseSchema: {
                    type: genai_1.Type.ARRAY,
                    description: 'A list of discovered candidate platforms.',
                    items: {
                        type: genai_1.Type.OBJECT,
                        properties: {
                            name: {
                                type: genai_1.Type.STRING,
                                description: 'The clean official name of the earning/cashback/reward platform.'
                            },
                            category: {
                                type: genai_1.Type.STRING,
                                description: 'The categorization, e.g., SURVEYS, CASHBACK, PRODUCT_TESTING, OFFERWALL, GIGS, or REWARDS.'
                            },
                            link: {
                                type: genai_1.Type.STRING,
                                description: 'The direct legitimate official HTTPS homepage URL of the platform.'
                            }
                        },
                        required: ['name', 'category', 'link']
                    }
                }
            }
        });
        responseText = result.text || '';
    }
    catch (error) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] Gemini crawl call failed:', error);
        return;
    }
    if (!responseText.trim()) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] Gemini response empty.');
        return;
    }
    // 4. Parse candidates and perform rigorous de-duplication checks
    let candidates = [];
    try {
        candidates = JSON.parse(responseText);
    }
    catch (error) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] JSON parse error on response text:', error);
        return;
    }
    if (!Array.isArray(candidates)) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] Parsed candidates output is not an array.');
        return;
    }
    // 5. Commit candidates (up to 10) in an atomic batch write
    const batch = db.batch();
    let addedCount = 0;
    for (const info of candidates) {
        if (addedCount >= 10) {
            break;
        }
        const name = (info.name || '').trim();
        const category = (info.category || 'REWARDS').trim().toUpperCase();
        const link = (info.link || '').trim();
        if (!name || !link)
            continue;
        // Ensure the link schema is https
        if (!link.toLowerCase().startsWith('https://')) {
            continue;
        }
        const lowerName = name.toLowerCase();
        // Parse hostname for domain comparison
        let domain = '';
        try {
            const urlTemp = new URL(link);
            domain = urlTemp.hostname.toLowerCase().replace('www.', '');
        }
        catch {
            continue;
        }
        // Verify name and domain aren't duplicated in existing list
        if (existingNames.has(lowerName) || existingDomains.has(domain)) {
            continue;
        }
        // Add them to safety-sets to prevent intra-response duplicates
        existingNames.add(lowerName);
        existingDomains.add(domain);
        const docId = db.collection('b_class_outposts').doc().id;
        const outpostRef = db.collection('b_class_outposts').doc(docId);
        batch.set(outpostRef, {
            name,
            category,
            link,
            marks: [],
            discovered_by: 'GEMBOT',
            discovered_at: admin.firestore.FieldValue.serverTimestamp()
        });
        addedCount++;
    }
    if (addedCount > 0) {
        await batch.commit();
        console.log(`[ GEMBOT_DISCOVERY_SUCCESS ] Successfully added ${addedCount} new B-Class outposts to the database.`);
    }
    else {
        console.log('[ GEMBOT_DISCOVERY_SUCCESS ] Discovery pass complete. No new unique outposts found.');
    }
});
//# sourceMappingURL=bclassDiscovery.js.map