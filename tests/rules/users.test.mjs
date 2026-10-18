// Run: npx firebase-tools emulators:exec --only firestore --project demo-adforge "node tests/rules/users.test.mjs firestore.rules"
// Needs: npm i --no-save @firebase/rules-unit-testing@4 firebase@11
// Attacker-style checks against the real firestore.rules via the emulator.
import { readFileSync } from 'fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, addDoc, deleteField } from 'firebase/firestore';

const rules = readFileSync(process.argv[2], 'utf8');
const env = await initializeTestEnvironment({ projectId: 'demo-adforge', firestore: { rules, host: '127.0.0.1', port: 8080 } });

const UID = 'abcdefghij1234567890';
const fresh = () => ({
  alias: `Acolyte_${UID.slice(0, 5)}`, alias_lower: `acolyte_${UID.slice(0, 5)}`, role: 'Acolyte',
  power: 0, wallet_balance: 0, escrow_balance: 0, streak: 0, referral_count: 0, referral_points: 0,
  crews_forged_total: 0, created_at: serverTimestamp(), last_ritual: null, last_chaos_post: null,
  hasWinningCelebration: false, sum_stakes: 0, production_24h: 0,
  referral_code: UID.substring(0, 8).toUpperCase(), referred_by: '', isBannerman: false, isKnight: false,
  bounty_claimed: false, breadloop_today: 0, last_breadloop_at: null, world_wall_signed: false,
  isTop500: false, is_council: false, pii_violations: 0, social_engineering_violations: 0,
  room_mute_expiry: null, room_boot_expiry: null, gem_contact_type: null
});

let pass = 0, fail = 0;
const t = async (name, p) => {
  try { await p; pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message?.slice(0, 120)); }
};

const me = env.authenticatedContext(UID).firestore();
const other = env.authenticatedContext('zzzzzzzzzz').firestore();
const meDoc = doc(me, 'users', UID);

// --- signup
await t('mint at signup blocked (wallet 1e6)', assertFails(setDoc(meDoc, { ...fresh(), wallet_balance: 1000000 })));
await t('self-Founder at signup blocked', assertFails(setDoc(meDoc, { ...fresh(), role: 'Founder' })));
await t('extra field at signup blocked (isArchitect)', assertFails(setDoc(meDoc, { ...fresh(), isArchitect: true })));
await t('cannot create someone else\'s profile', assertFails(setDoc(doc(other, 'users', UID), fresh())));
await t('real signup allowed', assertSucceeds(setDoc(meDoc, fresh())));

// --- profile updates
const blocked = {
  streak: 9999, last_ritual: serverTimestamp(), last_breadloop_at: serverTimestamp(), breadloop_today: 7,
  crew_id: 'ANY_CREW', clan_id: 'ANY_CLAN', clan_role: 'Founder', room_mute_expiry: 123,
  pii_violations: 3, wallet_balance: 5, power: 5, role: 'Founder', is_council: true,
  isArchitect: true, alias: 'Hacker', weight: 100, summons_expiry: 0
};
for (const [k, v] of Object.entries(blocked)) {
  await t(`update ${k} blocked`, assertFails(updateDoc(meDoc, { [k]: v })));
}
await t('backdated bump blocked', assertFails(updateDoc(meDoc, { last_bump_at: 0 })));
await t('backdated chaos post blocked', assertFails(updateDoc(meDoc, { last_chaos_post: 0 })));
await t('celebration=true blocked', assertFails(updateDoc(meDoc, { hasWinningCelebration: true })));
await t('bump (server time) allowed', assertSucceeds(updateDoc(meDoc, { last_bump_at: serverTimestamp() })));
await t('chaos post (server time) allowed', assertSucceeds(updateDoc(meDoc, { last_chaos_post: serverTimestamp() })));
await t('clear celebration allowed', assertSucceeds(updateDoc(meDoc, { hasWinningCelebration: false })));
await t('sign world wall allowed', assertSucceeds(updateDoc(meDoc, { world_wall_signed: true })));
await t('wall unsign blocked', assertFails(updateDoc(meDoc, { world_wall_signed: false })));
await t('edit other user blocked', assertFails(updateDoc(doc(other, 'users', UID), { last_bump_at: serverTimestamp() })));

// --- privacy: full profiles are owner-only; rosters read the public mirror
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'public_profiles', UID), { alias: 'x', power: 1 }));
await t('own profile readable', assertSucceeds(getDoc(meDoc)));
await t('other member cannot read my wallet profile', assertFails(getDoc(doc(other, 'users', UID))));
await t('other member reads my public profile', assertSucceeds(getDoc(doc(other, 'public_profiles', UID))));
await t('public profile not client-writable', assertFails(setDoc(doc(me, 'public_profiles', UID), { power: 999999 })));

// --- ledger
await t('forged ESCROW transaction blocked', assertFails(addDoc(collection(me, 'users', UID, 'transactions'),
  { type: 'ADGEM_OFFERWALL', ledger_impact: 'ESCROW', settled: false, delta: 1000000, timestamp: serverTimestamp() })));

await env.cleanup();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
