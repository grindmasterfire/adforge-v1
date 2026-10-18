// Run: npx firebase-tools emulators:exec --only firestore --project demo-adforge "node tests/rules/crews.test.mjs firestore.rules"
// Needs: npm i --no-save @firebase/rules-unit-testing@4 firebase@11
// Attacker-style checks for crew rules (crew docs, applications, signals, enclave).
import { readFileSync } from 'fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, addDoc, collection, deleteDoc, serverTimestamp } from 'firebase/firestore';

const rules = readFileSync(process.argv[2], 'utf8');
const env = await initializeTestEnvironment({ projectId: 'demo-adforge', firestore: { rules, host: '127.0.0.1', port: 8080 } });

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'crews', 'C1'), { name: 'Crew', founder_id: 'founder', members_count: 2, total_power: 10, handshake_status: 'NULL' });
  await setDoc(doc(db, 'users', 'founder'), { alias: 'Boss', role: 'Founder', crew_id: 'C1' });
  await setDoc(doc(db, 'users', 'mod'), { alias: 'Moddy', role: 'Mod', crew_id: 'C1' });
  await setDoc(doc(db, 'users', 'outsider'), { alias: 'Out', role: 'Acolyte', crew_id: null });
  await setDoc(doc(db, 'crews', 'C1', 'applications', 'A1'), { uid: 'outsider', crew_id: 'C1', status: 'PENDING', statement: 'hi' });
});

let pass = 0, fail = 0;
const t = async (name, p) => {
  try { await p; pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message?.slice(0, 120)); }
};
const as = (uid) => env.authenticatedContext(uid).firestore();
const app = (over) => ({ crew_id: 'C1', uid: 'outsider', alias: 'Out', power: 0, current_crew_id: null,
  statement: 'let me in', timestamp: serverTimestamp(), status: 'PENDING', ...over });

// crew docs
await t('client crew create blocked', assertFails(setDoc(doc(as('outsider'), 'crews', 'NEW'), { name: 'x', founder_id: 'outsider' })));
await t('inflate total_power blocked (member)', assertFails(updateDoc(doc(as('mod'), 'crews', 'C1'), { total_power: 99999999 })));
await t('inflate members_count blocked (outsider)', assertFails(updateDoc(doc(as('outsider'), 'crews', 'C1'), { members_count: 500 })));
await t('founder self-edit deed blocked', assertFails(updateDoc(doc(as('founder'), 'crews', 'C1'), { founder_id: 'outsider' })));
await t('founder direct dissolution write blocked', assertFails(updateDoc(doc(as('founder'), 'crews', 'C1'), { status: 'DECOMMISSIONING' })));

// applications
const apps = (uid) => collection(as(uid), 'crews', 'C1', 'applications');
await t('apply as someone else blocked', assertFails(addDoc(apps('outsider'), app({ uid: 'founder' }))));
await t('apply pre-approved blocked', assertFails(addDoc(apps('outsider'), app({ status: 'ACCEPTED' }))));
await t('apply with extra field blocked', assertFails(addDoc(apps('outsider'), app({ role: 'Founder' }))));
await t('apply to other crew id blocked', assertFails(addDoc(apps('outsider'), app({ crew_id: 'C2' }))));
await t('own application allowed', assertSucceeds(addDoc(apps('outsider'), app({}))));
await t('stranger deletes application blocked', assertFails(deleteDoc(doc(as('mod'), 'crews', 'C1', 'applications', 'A1'))));
await t('applicant withdraws own application allowed', assertSucceeds(deleteDoc(doc(as('outsider'), 'crews', 'C1', 'applications', 'A1'))));

// signals
const sig = (uid) => collection(as(uid), 'crews', 'C1', 'signals');
await t('signal impersonating founder blocked', assertFails(addDoc(sig('mod'), { uid: 'mod', author: 'Boss', content: 'x' })));
await t('signal with other uid blocked', assertFails(addDoc(sig('mod'), { uid: 'founder', author: 'Moddy', content: 'x' })));
await t('outsider signal blocked', assertFails(addDoc(sig('outsider'), { uid: 'outsider', author: 'Out', content: 'x' })));
await t('own signal allowed', assertSucceeds(addDoc(sig('mod'), { uid: 'mod', author: 'Moddy', content: 'x' })));

// enclave
const enc = (uid) => collection(as(uid), 'crews', 'C1', 'enclave_messages');
await t('enclave fake Founder role blocked', assertFails(addDoc(enc('mod'), { uid: 'mod', author: 'Moddy', role: 'Founder', content: 'x' })));
await t('enclave own message allowed', assertSucceeds(addDoc(enc('mod'), { uid: 'mod', author: 'Moddy', role: 'Mod', content: 'x' })));
await t('enclave thread own allowed', assertSucceeds(addDoc(collection(as('mod'), 'crews', 'C1', 'enclave_threads'), { uid: 'mod', author: 'Moddy', title: 'T' })));

await env.cleanup();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
