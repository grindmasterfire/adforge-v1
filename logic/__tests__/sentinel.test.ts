import { describe, it, expect } from 'vitest';
import { gembotSentinel } from '../sentinel';

describe('gembotSentinel — FORBIDDEN TERMS (hard gate)', () => {
  it('blocks PIT in any message', () => {
    const r = gembotSentinel('the PIT awaits', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('PIT');
    expect(r.filtered).toBe('[REDACTED]');
  });

  it('blocks SSN (case-insensitive via toUpperCase check)', () => {
    const r = gembotSentinel('my ssn is 000-00-0000', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.filtered).toBe('[REDACTED]');
  });

  it('blocks DOX in PRIVATE mode too', () => {
    const r = gembotSentinel('gonna DOX that acolyte', 'PRIVATE');
    expect(r.allowed).toBe(false);
  });

  it('blocks PASSPORT', () => {
    const r = gembotSentinel('drop that PASSPORT number', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('PASSPORT');
  });

  it('blocks USER ID forbidden term', () => {
    const r = gembotSentinel('send USER ID now', 'PUBLIC');
    expect(r.allowed).toBe(false);
  });
});

describe('gembotSentinel — PII ban triggers', () => {
  it('blocks email address in PUBLIC', () => {
    const r = gembotSentinel('reach me at crew@adforge.com', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('PII_DETECTED');
    expect(r.filtered).not.toContain('crew@adforge.com');
    expect(r.filtered).toContain('[REDACTED]');
  });

  it('blocks phone number in PUBLIC', () => {
    const r = gembotSentinel('call me 555-867-5309', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('PII_DETECTED');
  });

  it('blocks email in PRIVATE too (hard PII gate)', () => {
    const r = gembotSentinel('dm me foo@bar.com', 'PRIVATE');
    expect(r.allowed).toBe(false);
  });

  it('blocks physical address (5-digit zip)', () => {
    const r = gembotSentinel('meet me at 90210', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('ADDRESS_DETECTED');
  });

  it('blocks street address pattern (number+space+type, no name between)', () => {
    // ADDRESS_REGEX: \d+\s(ST|AVE|RD|...) — requires digit directly before street type
    // "123 ST" matches; "123 MAIN ST" does NOT (word between number and suffix)
    const r = gembotSentinel('drop off at 456 RD', 'PUBLIC');
    expect(r.allowed).toBe(false);
  });
});

describe('gembotSentinel — PUBLIC mode link/social/money blocking', () => {
  it('blocks https link', () => {
    const r = gembotSentinel('check out https://adforge.app now', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('EXTERNAL_LINKS_REJECTED');
  });

  it('blocks bare .com domain', () => {
    const r = gembotSentinel('visit adforge.com', 'PUBLIC');
    expect(r.allowed).toBe(false);
  });

  it('blocks @handle mention', () => {
    const r = gembotSentinel('follow @fire_lord99 for alpha', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('SOCIAL_HANDLES_REJECTED');
  });

  it('blocks IG: social prefix', () => {
    const r = gembotSentinel('IG:theguy on the gram', 'PUBLIC');
    expect(r.allowed).toBe(false);
  });

  it('blocks DISCORD: social prefix', () => {
    const r = gembotSentinel('DISCORD:server_name', 'PUBLIC');
    expect(r.allowed).toBe(false);
  });

  it('blocks $moneytag', () => {
    const r = gembotSentinel('load up on $ADFORGE coin', 'PUBLIC');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('FINANCIAL_TAGS_REJECTED');
  });

  it('allows clean plain-text message', () => {
    const r = gembotSentinel('gm crew lets get that bread today', 'PUBLIC');
    expect(r.allowed).toBe(true);
    expect(r.reason).toBeUndefined();
  });

  it('first violation reason is preserved (not overwritten by later violations)', () => {
    // Email fires first (PII), then link filter also fires — reason should be PII
    const r = gembotSentinel('email foo@bar.com and visit adforge.app', 'PUBLIC');
    expect(r.reason).toContain('PII_DETECTED');
  });
});

describe('gembotSentinel — PRIVATE mode (links blocked, socials/money pass)', () => {
  it('blocks https link in PRIVATE', () => {
    const r = gembotSentinel('discord.gg/adforge', 'PRIVATE');
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain('EXTERNAL_LINKS_REJECTED');
  });

  it('allows @handle in PRIVATE', () => {
    const r = gembotSentinel('find me @cryptobro on socials', 'PRIVATE');
    expect(r.allowed).toBe(true);
  });

  it('allows $moneytag in PRIVATE', () => {
    const r = gembotSentinel('watching $BTC tonight', 'PRIVATE');
    expect(r.allowed).toBe(true);
  });

  it('allows IG: prefix in PRIVATE', () => {
    const r = gembotSentinel('IG:mygram123', 'PRIVATE');
    expect(r.allowed).toBe(true);
  });

  it('allows clean message in PRIVATE', () => {
    const r = gembotSentinel('lets coordinate crew raid at 9pm', 'PRIVATE');
    expect(r.allowed).toBe(true);
  });
});

describe('gembotSentinel — CHAOS mode (sanitize only, always allowed)', () => {
  it('is always allowed regardless of content', () => {
    const r = gembotSentinel('$DOGE @handle https://bad.com IG:spam', 'CHAOS');
    expect(r.allowed).toBe(true);
    expect(r.reason).toBeUndefined();
  });

  it('silently redacts email in CHAOS', () => {
    const r = gembotSentinel('mail me at test@test.com for keys', 'CHAOS');
    expect(r.allowed).toBe(true);
    expect(r.filtered).not.toContain('test@test.com');
    expect(r.filtered).toContain('[REDACTED]');
  });

  it('passes links and social handles through in CHAOS unmodified', () => {
    const r = gembotSentinel('join @handle at discord.gg', 'CHAOS');
    expect(r.filtered).toContain('@handle');
    expect(r.filtered).toContain('discord.gg');
  });

  it('redacts physical address in CHAOS', () => {
    const r = gembotSentinel('come to 12345 main street', 'CHAOS');
    expect(r.filtered).not.toContain('12345');
  });
});
