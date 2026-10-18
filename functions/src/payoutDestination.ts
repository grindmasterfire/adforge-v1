import { HttpsError } from 'firebase-functions/v2/https';
import * as crypto from 'crypto';

export const PAYOUT_METHODS = ['PAYPAL', 'VENMO', 'CASHAPP', 'GOOGLE_PLAY'] as const;

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/;

/**
 * normalizeDestination
 * Where the money goes, in one canonical form per method so the same account
 * can't be registered twice with different spelling (case, missing @ or $).
 */
export function normalizeDestination(method: string, raw: unknown): string {
  const v = String(raw || '').trim().toLowerCase();
  if (method === 'PAYPAL' || method === 'GOOGLE_PLAY') {
    if (EMAIL.test(v)) return v;
    throw new HttpsError('invalid-argument', 'Enter the email address for this payout.');
  }
  if (method === 'VENMO') {
    const h = v.replace(/^@/, '');
    if (/^[a-z0-9_-]{5,30}$/.test(h)) return `@${h}`;
    throw new HttpsError('invalid-argument', 'Enter your Venmo @username.');
  }
  if (method === 'CASHAPP') {
    const h = v.replace(/^\$/, '');
    if (/^[a-z][a-z0-9_-]{0,19}$/.test(h)) return `$${h}`;
    throw new HttpsError('invalid-argument', 'Enter your Cash App $cashtag.');
  }
  throw new HttpsError('invalid-argument', 'A valid payout method is required.');
}

/** Doc id for payout_destinations: hashed so the raw handle isn't the key. */
export const destinationKey = (method: string, normalized: string): string =>
  crypto.createHash('sha256').update(`${method}:${normalized}`).digest('hex');
