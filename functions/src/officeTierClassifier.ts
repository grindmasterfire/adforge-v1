import * as admin from 'firebase-admin';
import { remainingBudgetFraction } from './officeBudget';

export type OfficeTier = 'FIRST_CLASS' | 'SECOND_CLASS' | 'THIRD_CLASS';

// Designed fresh — no existing sentiment/tier keyword lists in the codebase to draw from.
const POSITIVE_NEUTRAL_KEYWORDS = [
  'thanks', 'thank you', 'love', 'awesome', 'great', 'happy', 'excited',
  'won', 'earned', 'finally', 'proud', 'appreciate', 'nice', 'good job'
];

const SECOND_CLASS_MIN_REMAINING = 0.2;
const THIRD_CLASS_MIN_REMAINING = 0.6;
const LONELY_POSTER_STREAK = 3;

function hasQuestionMark(content: string): boolean {
  return content.includes('?');
}

function looksLikeReactionOrOpinion(lowerContent: string): boolean {
  return POSITIVE_NEUTRAL_KEYWORDS.some(k => lowerContent.includes(k));
}

/**
 * isDuplicateOfRecentAnswer
 * "Answered posts" has no real linkage in the data model — no parent/reply field ties a
 * question to its answer. Approximated as: does this question share significant keyword
 * overlap with any of Little Gem's own last 20 Office responses? Keyword-only, no model
 * call, per Task 5 Step 4.
 */
async function isDuplicateOfRecentAnswer(db: admin.firestore.Firestore, boardId: string, content: string): Promise<boolean> {
  const questionWords = new Set(content.toLowerCase().split(/\s+/).filter(w => w.length > 3));
  if (questionWords.size === 0) return false;

  // Requires the isAiResponse(asc)+timestamp(desc) composite index in firestore.indexes.json.
  // Falls back to "not a duplicate" on any query failure (e.g. index not yet deployed) rather
  // than throwing uncaught and silently killing FIRST_CLASS responses for the whole trigger.
  let recentAnswers: admin.firestore.QuerySnapshot;
  try {
    recentAnswers = await db
      .collection(`world_wall/${boardId}/posts`)
      .where('isAiResponse', '==', true)
      .orderBy('timestamp', 'desc')
      .limit(20)
      .get();
  } catch (err: any) {
    console.error('[OFFICE_TIER] isDuplicateOfRecentAnswer query failed:', err.message);
    return false;
  }

  return recentAnswers.docs.some(docSnap => {
    const answerContent = (docSnap.data().content || '').toLowerCase();
    const overlap = Array.from(questionWords).filter(w => answerContent.includes(w));
    return overlap.length >= Math.ceil(questionWords.size * 0.5);
  });
}

/**
 * hasLonelyPosterPattern
 * "No responses" reuses the same quote-link backlink heuristic ThreadEngine.tsx already
 * uses client-side (searching sibling post content for '>>[hash]') — there's no real
 * reply-count field. Same limitation as the client: misses replies that don't use the
 * explicit quote syntax. Observability only here — THIRD_CLASS response behavior is
 * uniform regardless of cause, this just surfaces the signal for future tuning.
 */
async function hasLonelyPosterPattern(db: admin.firestore.Firestore, boardId: string, authorUid: string): Promise<boolean> {
  const recentPosts = await db
    .collection(`world_wall/${boardId}/posts`)
    .orderBy('timestamp', 'desc')
    .limit(50)
    .get();

  const allDocs = recentPosts.docs.map(d => d.data());
  const authorPosts = recentPosts.docs.filter(d => d.data().uid === authorUid).slice(0, LONELY_POSTER_STREAK);
  if (authorPosts.length < LONELY_POSTER_STREAK) return false;

  return authorPosts.every(postDoc => {
    const hash = postDoc.data().hash;
    if (!hash) return true;
    return !allDocs.some(other => (other.content || '').includes(`>>[${hash}]`));
  });
}

/**
 * classifyOfficeTier
 * Keyword-only tier classification (no model call) plus token-priority budget gating.
 * Returns null when the tier's budget threshold isn't met — caller skips the Office
 * response entirely for this post.
 */
export async function classifyOfficeTier(
  db: admin.firestore.Firestore,
  boardId: string,
  postData: admin.firestore.DocumentData,
  postId: string
): Promise<OfficeTier | null> {
  const content: string = postData.content || '';
  const lowerContent = content.toLowerCase();
  const authorUid = postData.uid;

  let tier: OfficeTier;

  if (hasQuestionMark(content) && !(await isDuplicateOfRecentAnswer(db, boardId, content))) {
    tier = 'FIRST_CLASS';
  } else if (!hasQuestionMark(content) && looksLikeReactionOrOpinion(lowerContent)) {
    tier = 'SECOND_CLASS';
  } else {
    tier = 'THIRD_CLASS';
    if (authorUid && await hasLonelyPosterPattern(db, boardId, authorUid)) {
      console.log(`[OFFICE_TIER] Lonely-poster pattern detected for uid ${authorUid} in board ${boardId}, post ${postId}.`);
    }
  }

  if (tier === 'FIRST_CLASS') return tier;

  const remaining = await remainingBudgetFraction(db);
  if (tier === 'SECOND_CLASS') return remaining > SECOND_CLASS_MIN_REMAINING ? tier : null;
  return remaining > THIRD_CLASS_MIN_REMAINING ? tier : null;
}
