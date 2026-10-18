/**
 * AdForge Sentinel Node V1.3
 * Synchronous data protocol enforcement.
 * NO ASYNC. CLINICAL GREEDY REGEX.
 */

type ContextType = 'PUBLIC' | 'PRIVATE' | 'CHAOS';

interface SentinelResult {
  allowed: boolean;
  reason?: string;
  filtered: string;
}

// THE FORBIDDEN DICTIONARY
const FORBIDDEN_TERMS = ["PIT", "USER ID", "PASSPORT", "SSN", "DOX"];

// HIGH-RISK PII (BAN TRIGGERS)
const EMAIL_REGEX = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,4}/gi;
const PHONE_REGEX = /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;

// GREEDY ENFORCEMENT ENGINE
const MONEY_TAG_REGEX = /\$[a-z0-9_]{1,20}/gi;
const SOCIAL_HANDLE_REGEX = /(@[a-z0-9_]{1,30})|(IG:|FB:|TIKTOK:|DISCORD:)/gi;
const GREEDY_LINK_REGEX = /(https?:\/\/[^\s]+)|([a-z0-9]+\.(com|net|org|gg|me|app)\b)/gi;
const ADDRESS_REGEX = /\b\d{5}\b|(\d+\s(ST|AVE|RD|BLVD|DR|LN|CT)\b)/gi;

/**
 * gembotSentinel: Clinical logical gate for clinical data flows.
 * @param input - The raw data string to be analyzed.
 * @param context - PUBLIC (Strict) or PRIVATE (Lax for coordination).
 */
export const gembotSentinel = (input: string, context: ContextType): SentinelResult => {
  let filtered = input;
  let allowed = true;
  let reason = undefined;

  // CHAOS MODE BRANCH: BYPASS WORD/LINK/SOCIAL FILTERS, SILENTLY SANITIZE HARD PII
  if (context === 'CHAOS') {
    EMAIL_REGEX.lastIndex = 0; // Reset EMAIL_REGEX lastIndex to prevent stateful RegExp tracking bug
    PHONE_REGEX.lastIndex = 0; // Reset PHONE_REGEX lastIndex to prevent stateful RegExp tracking bug
    if (EMAIL_REGEX.test(input) || PHONE_REGEX.test(input)) {
      EMAIL_REGEX.lastIndex = 0; // Reset EMAIL_REGEX lastIndex before .replace() to ensure correct replacement execution
      PHONE_REGEX.lastIndex = 0; // Reset PHONE_REGEX lastIndex before .replace() to ensure correct replacement execution
      filtered = filtered.replace(EMAIL_REGEX, "[REDACTED]").replace(PHONE_REGEX, "[REDACTED]");
    }

    ADDRESS_REGEX.lastIndex = 0; // Reset ADDRESS_REGEX lastIndex to prevent stateful RegExp tracking bug
    if (ADDRESS_REGEX.test(input)) {
      ADDRESS_REGEX.lastIndex = 0; // Reset ADDRESS_REGEX lastIndex before .replace() to ensure correct replacement execution
      filtered = filtered.replace(ADDRESS_REGEX, "[REDACTED]");
    }

    return { allowed: true, filtered };
  }

  // 1. FORBIDDEN TERMS (HARD GATE)
  for (const term of FORBIDDEN_TERMS) {
    // Whole words only: "PIT" must not block HOSPITAL or PITCH
    if (new RegExp(`\\b${term}\\b`).test(input.toUpperCase())) {
      return { 
        allowed: false, 
        reason: `PROTOCOL_VIOLATION: FORBIDDEN_TERM [${term}]`, 
        filtered: "[REDACTED]" 
      };
    }
  }

  // 2. HIGH-RISK PII (BAN_TRIGGER LOGIC)
  EMAIL_REGEX.lastIndex = 0; // Reset EMAIL_REGEX lastIndex to prevent stateful RegExp tracking bug
  PHONE_REGEX.lastIndex = 0; // Reset PHONE_REGEX lastIndex to prevent stateful RegExp tracking bug
  if (EMAIL_REGEX.test(input) || PHONE_REGEX.test(input)) {
    allowed = false;
    reason = "PROTOCOL_VIOLATION: PII_DETECTED [BAN_TRIGGER]";
    EMAIL_REGEX.lastIndex = 0; // Reset EMAIL_REGEX lastIndex before .replace() to ensure correct replacement execution
    PHONE_REGEX.lastIndex = 0; // Reset PHONE_REGEX lastIndex before .replace() to ensure correct replacement execution
    filtered = filtered.replace(EMAIL_REGEX, "[REDACTED]").replace(PHONE_REGEX, "[REDACTED]");
  }

  // 3. PHYSICAL ADDRESS PROTECTION (BAN_TRIGGER LOGIC)
  ADDRESS_REGEX.lastIndex = 0; // Reset ADDRESS_REGEX lastIndex to prevent stateful RegExp tracking bug
  if (ADDRESS_REGEX.test(input)) {
    allowed = false;
    if (!reason) reason = "PROTOCOL_VIOLATION: ADDRESS_DETECTED [BAN_TRIGGER]";
    ADDRESS_REGEX.lastIndex = 0; // Reset ADDRESS_REGEX lastIndex before .replace() to ensure correct replacement execution
    filtered = filtered.replace(ADDRESS_REGEX, "[REDACTED]");
  }

  // 4. CONTEXTUAL SOLDER
  if (context === 'PUBLIC') {
    // PUBLIC: BLOCK EVERYTHING
    GREEDY_LINK_REGEX.lastIndex = 0; // Reset GREEDY_LINK_REGEX lastIndex to prevent stateful RegExp tracking bug
    if (GREEDY_LINK_REGEX.test(input)) {
      allowed = false;
      if (!reason) reason = "PROTOCOL_VIOLATION: EXTERNAL_LINKS_REJECTED";
      GREEDY_LINK_REGEX.lastIndex = 0; // Reset GREEDY_LINK_REGEX lastIndex before .replace() to ensure correct replacement execution
      filtered = filtered.replace(GREEDY_LINK_REGEX, "[REDACTED]");
    }
    SOCIAL_HANDLE_REGEX.lastIndex = 0; // Reset SOCIAL_HANDLE_REGEX lastIndex to prevent stateful RegExp tracking bug
    if (SOCIAL_HANDLE_REGEX.test(input)) {
      allowed = false;
      if (!reason) reason = "PROTOCOL_VIOLATION: SOCIAL_HANDLES_REJECTED";
      SOCIAL_HANDLE_REGEX.lastIndex = 0; // Reset SOCIAL_HANDLE_REGEX lastIndex before .replace() to ensure correct replacement execution
      filtered = filtered.replace(SOCIAL_HANDLE_REGEX, "[REDACTED]");
    }
    MONEY_TAG_REGEX.lastIndex = 0; // Reset MONEY_TAG_REGEX lastIndex to prevent stateful RegExp tracking bug
    if (MONEY_TAG_REGEX.test(input)) {
      allowed = false;
      if (!reason) reason = "PROTOCOL_VIOLATION: FINANCIAL_TAGS_REJECTED";
      MONEY_TAG_REGEX.lastIndex = 0; // Reset MONEY_TAG_REGEX lastIndex before .replace() to ensure correct replacement execution
      filtered = filtered.replace(MONEY_TAG_REGEX, "[REDACTED]");
    }
  } else {
    // PRIVATE: ALLOW SOCIALS/MONEYTAGS BUT STILL BLOCK LINKS
    GREEDY_LINK_REGEX.lastIndex = 0; // Reset GREEDY_LINK_REGEX lastIndex to prevent stateful RegExp tracking bug
    if (GREEDY_LINK_REGEX.test(input)) {
      allowed = false;
      if (!reason) reason = "PROTOCOL_VIOLATION: EXTERNAL_LINKS_REJECTED";
      GREEDY_LINK_REGEX.lastIndex = 0; // Reset GREEDY_LINK_REGEX lastIndex before .replace() to ensure correct replacement execution
      filtered = filtered.replace(GREEDY_LINK_REGEX, "[REDACTED]");
    }
    // Note: Socials and Moneytags pass through here per the Manga Charter.
  }

  return { allowed, reason, filtered };
};