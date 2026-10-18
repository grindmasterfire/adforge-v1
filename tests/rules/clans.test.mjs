// Run: npx firebase-tools emulators:exec --only firestore --project demo-adforge "node tests/rules/clans.test.mjs firestore.rules"
// Needs: npm i --no-save @firebase/rules-unit-testing@4 firebase@11
// Attacker-style checks for clan rules.
import { readFileSync } from 'fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, addDoc, collection } from 'firebase/firestore';

const rules = readFileSync(process.argv[2], 'utf8');
const env = await initializeTestEnvironment({ projectId: 'demo-adforge', firestore: { rules, host: '127.0.0.1', port: 8080 } });

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'clans', 'K1'), { name: 'Clan', founder_uid: 'king', member_crews: ['C1'], activeCrews: 1 });
  await setDoc(doc(db, 'users', 'king'), { alias: 'King', role: 'Founder', crew_id: 'C1', clan_id: 'K1' });
  await setDoc(doc(db, 'users', 'member'), { alias: 'Mem', role: 'Acolyte', crew_id: 'C1', clan_id: 'K1' });
  await setDoc(doc(db, 'users', 'outsider'), { alias: 'Out', role: 'Founder', crew_id: 'C9', clan_id: null });
  await setDoc(doc(db, 'users', 'muted'), { alias: 'Hush', role: 'Acolyte', crew_id: 'C1', clan_id: 'K1', clan_mute_expiry: Date.now() + 600000 });
  await setDoc(doc(db, 'users', 'expired'), { alias: 'Free', role: 'Acolyte', crew_id: 'C1', clan_id: 'K1', clan_mute_expiry: Date.now() - 600000 });
  await setDoc(doc(db, 'users', 'clanmod'), { alias: 'CMod', role: 'Acolyte', clan_role: 'Mod', crew_id: 'C1', clan_id: 'K1' });
  await setDoc(doc(db, 'clans', 'K1', 'applications', 'P1'), { crew_id: 'C9', status: 'PENDING', votes_for: 0 });
});

let pass = 0, fail = 0;
const t = async (name, p) => {
  try { await p; pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message?.slice(0, 120)); }
};
const as = (uid) => env.authenticatedContext(uid).firestore();

await t('client clan create blocked', assertFails(setDoc(doc(as('outsider'), 'clans', 'NEW'), { name: 'x', founder_uid: 'outsider' })));
await t('clan founder edit blocked', assertFails(updateDoc(doc(as('king'), 'clans', 'K1'), { activeCrews: 99 })));
await t('inject crew into clan blocked', assertFails(setDoc(doc(as('outsider'), 'clans', 'K1', 'crews', 'C9'), { joined: true })));
await t('forge application blocked', assertFails(addDoc(collection(as('outsider'), 'clans', 'K1', 'applications'), { crew_id: 'C9', status: 'PENDING' })));
await t('stuff ballot blocked', assertFails(updateDoc(doc(as('outsider'), 'clans', 'K1', 'applications', 'P1'), { votes_for: 50, status: 'ACCEPTED' })));
await t('impersonate in clan signal blocked', assertFails(addDoc(collection(as('member'), 'clans', 'K1', 'signal'), { uid: 'member', author: 'King', content: 'x' })));
await t('outsider wall post blocked', assertFails(addDoc(collection(as('outsider'), 'clans', 'K1', 'wall'), { uid: 'outsider', author: 'Out', content: 'x' })));
await t('member own signal allowed', assertSucceeds(addDoc(collection(as('member'), 'clans', 'K1', 'signal'), { uid: 'member', author: 'Mem', role: 'Acolyte', content: 'x' })));
await t('member own wall post allowed', assertSucceeds(addDoc(collection(as('member'), 'clans', 'K1', 'wall'), { uid: 'member', author: 'Mem', content: 'x' })));
await t('acolyte enclave post blocked', assertFails(addDoc(collection(as('member'), 'clans', 'K1', 'enclave_messages'), { uid: 'member', author: 'Mem', role: 'Acolyte', content: 'x' })));
await t('founder enclave post allowed', assertSucceeds(addDoc(collection(as('king'), 'clans', 'K1', 'enclave_messages'), { uid: 'king', author: 'King', role: 'Founder', content: 'x' })));
await t('muted member signal blocked', assertFails(addDoc(collection(as('muted'), 'clans', 'K1', 'signal'), { uid: 'muted', author: 'Hush', role: 'Acolyte', content: 'x' })));
await t('muted member wall post blocked', assertFails(addDoc(collection(as('muted'), 'clans', 'K1', 'wall'), { uid: 'muted', author: 'Hush', content: 'x' })));
await t('expired mute can post again', assertSucceeds(addDoc(collection(as('expired'), 'clans', 'K1', 'wall'), { uid: 'expired', author: 'Free', content: 'x' })));
await t('clan-appointed Mod enters enclave', assertSucceeds(addDoc(collection(as('clanmod'), 'clans', 'K1', 'enclave_messages'), { uid: 'clanmod', author: 'CMod', role: 'Acolyte', content: 'x' })));

await env.cleanup();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
