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
const VALID_CATEGORIES = ['RESEARCH_FEEDBACK', 'CASHBACK_COUPONS', 'GPT_INCENTIVE', 'AFFILIATE_REFERRAL'];
const DUPLICATE_RUN_GUARD_MS = 20 * 60 * 60 * 1000; // 20h — covers a same-day double-fire, not next week's real run
const RUNNING_STALE_MS = 4 * 60 * 60 * 1000; // 4h — covers the worst-case timeout without blocking next week's run
const SYSTEM_INSTRUCTION = `You are Gembot's B-Class Discovery Module for AdForge, a cooperative earning platform. Your job is to find and evaluate legitimate external earning opportunities for AdForge members.

Search for platforms in these four categories:
1. RESEARCH_FEEDBACK — Professional research and feedback platforms (UserTesting, Prolific, Respondent.io and similar)
2. CASHBACK_COUPONS — Cashback and coupon engines (Rakuten, Honey and similar)
3. GPT_INCENTIVE — Get-paid-to incentive chains (InboxDollars, Swagbucks and similar)
4. AFFILIATE_REFERRAL — Digital affiliate and referral hubs (Amazon Associates, ClickBank and similar)

For each platform you find, evaluate it against these criteria:
- Is it currently active and paying out? (Search for recent payment proofs or complaints from the last 30 days)
- Does it have a legitimate web presence with real SEO metadata?
- Is it free to join with no required upfront payment?

Score each as one of:
ACTIVE — responding, paying, no major recent complaints
DEGRADED — operating but with significant recent complaints about delayed or missing payouts
DEAD — 404, shutdown announced, or no activity in 90+ days

For each ACTIVE listing return ONLY a JSON object with:
{
  name: string,         // platform name
  url: string,          // canonical URL
  category: string,     // one of: RESEARCH_FEEDBACK, CASHBACK_COUPONS, GPT_INCENTIVE, AFFILIATE_REFERRAL
  status: 'ACTIVE',
  description: string,  // pulled from the platform's own SEO meta description, max 160 characters, no editorial additions
  verified_at: string   // ISO date string of this check
}

Return a JSON array of ACTIVE listings only. No DEGRADED or DEAD listings in the output. No markdown, no explanation, JSON only. Maximum 10 listings per run.`;
/**
 * gembotBClassDiscovery
 * Purpose: A weekly scheduled Cloud Function that automates the discovery of B-Class reward
 * and cashback platforms. Uses Google Search Grounding with Gemini to fetch candidates,
 * filters against existing listings to eliminate duplicates, and logs up to 10 new ACTIVE
 * outposts to Firestore. Live ratings are subsequently organically curated by users via
 * Community Notes.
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
    // Idempotency guard (lighter than gembotVarianceAudit's) — prevents a duplicate run if
    // Cloud Scheduler fires the Sunday job twice.
    const lockRef = db.collection('audits_meta').doc('bclass_discovery');
    const lockSnap = await lockRef.get();
    if (lockSnap.exists) {
        const lockData = lockSnap.data() || {};
        const startedAtMs = typeof lockData.started_at?.toMillis === 'function' ? lockData.started_at.toMillis() : 0;
        const completedAtMs = typeof lockData.completed_at?.toMillis === 'function' ? lockData.completed_at.toMillis() : 0;
        const stillRunning = lockData.status === 'RUNNING' && Date.now() - startedAtMs < RUNNING_STALE_MS;
        const recentlyCompleted = lockData.status === 'COMPLETE' && Date.now() - completedAtMs < DUPLICATE_RUN_GUARD_MS;
        if (stillRunning || recentlyCompleted) {
            console.log('[ GEMBOT_DISCOVERY ] Duplicate run guard tripped. Skipping.');
            return;
        }
    }
    await lockRef.set({ status: 'RUNNING', started_at: admin.firestore.FieldValue.serverTimestamp() });
    // 1. Fetch existing B-Class outposts to build a local deduplication repository
    let existingNames;
    let existingDomains;
    try {
        const outpostsSnap = await db.collection('b_class_outposts').get();
        existingNames = new Set(outpostsSnap.docs.map(doc => doc.data().name?.toLowerCase()?.trim()).filter(Boolean));
        existingDomains = new Set(outpostsSnap.docs
            .map(doc => {
            const link = doc.data().link || '';
            try {
                return new URL(link).hostname.toLowerCase().replace('www.', '');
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
        await lockRef.set({ status: 'COMPLETE', listings_found: 0, completed_at: admin.firestore.FieldValue.serverTimestamp() });
        return;
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] GEMINI_API_KEY secret is not present in environment.');
        await lockRef.set({ status: 'COMPLETE', listings_found: 0, completed_at: admin.firestore.FieldValue.serverTimestamp() });
        return;
    }
    const ai = new genai_1.GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    const excludeListString = existingNames.size > 0 ? Array.from(existingNames).join(', ') : 'None';
    const contents = `Existing verified platforms to exclude (already cataloged, do not recommend these or domain variations of them): [${excludeListString}]`;
    let responseText = '';
    try {
        const result = await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents,
            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                tools: [{ googleSearch: {} }],
                responseMimeType: 'application/json',
                responseSchema: {
                    type: genai_1.Type.ARRAY,
                    description: 'A list of discovered ACTIVE candidate platforms.',
                    items: {
                        type: genai_1.Type.OBJECT,
                        properties: {
                            name: { type: genai_1.Type.STRING, description: 'The clean official platform name.' },
                            url: { type: genai_1.Type.STRING, description: 'The canonical HTTPS homepage URL.' },
                            category: { type: genai_1.Type.STRING, description: 'One of: RESEARCH_FEEDBACK, CASHBACK_COUPONS, GPT_INCENTIVE, AFFILIATE_REFERRAL.' },
                            status: { type: genai_1.Type.STRING, description: "Always 'ACTIVE' — only ACTIVE listings should be returned." },
                            description: { type: genai_1.Type.STRING, description: "Pulled from the platform's own SEO meta description, max 160 characters, no editorial additions." },
                            verified_at: { type: genai_1.Type.STRING, description: 'ISO date string of this check.' }
                        },
                        required: ['name', 'url', 'category', 'status', 'description', 'verified_at']
                    }
                }
            }
        });
        responseText = result.text || '';
    }
    catch (error) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] Gemini crawl call failed:', error);
        await lockRef.set({ status: 'COMPLETE', listings_found: 0, completed_at: admin.firestore.FieldValue.serverTimestamp() });
        return;
    }
    if (!responseText.trim()) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] Gemini response empty.');
        await lockRef.set({ status: 'COMPLETE', listings_found: 0, completed_at: admin.firestore.FieldValue.serverTimestamp() });
        return;
    }
    let candidates = [];
    try {
        candidates = JSON.parse(responseText);
    }
    catch (error) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] JSON parse error on response text:', error);
        await lockRef.set({ status: 'COMPLETE', listings_found: 0, completed_at: admin.firestore.FieldValue.serverTimestamp() });
        return;
    }
    if (!Array.isArray(candidates)) {
        console.error('[ GEMBOT_DISCOVERY_ERROR ] Parsed candidates output is not an array.');
        await lockRef.set({ status: 'COMPLETE', listings_found: 0, completed_at: admin.firestore.FieldValue.serverTimestamp() });
        return;
    }
    const batch = db.batch();
    let addedCount = 0;
    for (const info of candidates) {
        if (addedCount >= 10)
            break;
        const name = (info.name || '').trim();
        const category = (info.category || '').trim().toUpperCase();
        const url = (info.url || '').trim();
        const status = (info.status || '').trim().toUpperCase();
        const description = (info.description || '').trim().slice(0, 160);
        const verifiedAt = (info.verified_at || '').trim() || new Date().toISOString();
        if (!name || !url)
            continue;
        // Belt-and-suspenders — the system instruction already asks for ACTIVE-only output.
        if (status !== 'ACTIVE')
            continue;
        if (!VALID_CATEGORIES.includes(category))
            continue;
        if (!url.toLowerCase().startsWith('https://'))
            continue;
        const lowerName = name.toLowerCase();
        let domain = '';
        try {
            domain = new URL(url).hostname.toLowerCase().replace('www.', '');
        }
        catch {
            continue;
        }
        if (existingNames.has(lowerName) || existingDomains.has(domain))
            continue;
        existingNames.add(lowerName);
        existingDomains.add(domain);
        const docId = db.collection('b_class_outposts').doc().id;
        const outpostRef = db.collection('b_class_outposts').doc(docId);
        batch.set(outpostRef, {
            name,
            category,
            link: url, // Firestore field stays 'link' — BClassOutpost.tsx reads data.link, not data.url.
            description,
            verified_at: verifiedAt,
            marks: [], // Preserved — BClassOutpost.tsx renders route.marks for community ratings.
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
    await lockRef.set({
        status: 'COMPLETE',
        listings_found: addedCount,
        completed_at: admin.firestore.FieldValue.serverTimestamp()
    });
});
//# sourceMappingURL=bclassDiscovery.js.map