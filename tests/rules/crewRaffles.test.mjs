// Run: npx firebase-tools emulators:exec --only firestore --project demo-adforge "node tests/rules/crewRaffles.test.mjs firestore.rules"
// Needs: npm i --no-save @firebase/rules-unit-testing@4 firebase@11
// Crew monthly drums must be invisible outside the crew and unwritable by any client.
import { readFileSync } from 'fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, addDoc, collection, query, where } from 'firebase/firestore';

const rules = readFileSync(process.argv[2], 'utf8');
const env = await initializeTestEnvironment({ projectId: 'demo-adforge', firestore: { rules, host: '127.0.0.1', port: 8080 } });

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'users', 'member'), { alias: 'M', role: 'Acolyte', crew_id: 'C1' });
  await setDoc(doc(db, 'users', 'rival'), { alias: 'R', role: 'Founder', crew_id: 'C2' });
  await setDoc(doc(db, 'crew_raffles', 'R1'), { crew_id: 'C1', status: 'ACTIVE', pot: 10, price: 5 });
  await setDoc(doc(db, 'crew_raffles', 'R1', 'tickets', 'T1'), { uid: 'member', serial: 'T-X' });
  await setDoc(doc(db, 'crew_raffle_history', 'R0'), { crew_id: 'C1', jackpot: 7 });
});

let pass = 0, fail = 0;
const t = async (name, p) => {
  try { await p; pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message?.slice(0, 120)); }
};
const as = (uid) => env.authenticatedContext(uid).firestore();
const crewQ = (uid, crew) => query(collection(as(uid), 'crew_raffles'), where('crew_id', '==', crew), where('status', '==', 'ACTIVE'));

await t('member reads own crew drum', assertSucceeds(getDoc(doc(as('member'), 'crew_raffles', 'R1'))));
await t('member lists own crew drums', assertSucceeds(getDocs(crewQ('member', 'C1'))));
await t('buyer reads own drum tickets', assertSucceeds(getDocs(query(collection(as('member'), 'crew_raffles', 'R1', 'tickets'), where('uid', '==', 'member')))));
await t('crewmate cannot list everyone\'s tickets', assertFails(getDocs(collection(as('member'), 'crew_raffles', 'R1', 'tickets'))));
await t('member reads crew history', assertSucceeds(getDoc(doc(as('member'), 'crew_raffle_history', 'R0'))));
await t('rival reads other crew drum blocked', assertFails(getDoc(doc(as('rival'), 'crew_raffles', 'R1'))));
await t('rival lists other crew drums blocked', assertFails(getDocs(crewQ('rival', 'C1'))));
await t('rival unfiltered list blocked', assertFails(getDocs(collection(as('rival'), 'crew_raffles'))));
await t('rival reads drum tickets blocked', assertFails(getDocs(collection(as('rival'), 'crew_raffles', 'R1', 'tickets'))));
await t('rival reads crew history blocked', assertFails(getDoc(doc(as('rival'), 'crew_raffle_history', 'R0'))));
await t('anon read blocked', assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'crew_raffles', 'R1'))));
await t('client seed blocked', assertFails(setDoc(doc(as('rival'), 'crew_raffles', 'R9'), { crew_id: 'C2', status: 'ACTIVE' })));
await t('client pot inflate blocked', assertFails(updateDoc(doc(as('member'), 'crew_raffles', 'R1'), { pot: 999999 })));
await t('client ticket forge blocked', assertFails(addDoc(collection(as('member'), 'crew_raffles', 'R1', 'tickets'), { uid: 'member', serial: 'T-FAKE' })));
await t('client history forge blocked', assertFails(setDoc(doc(as('member'), 'crew_raffle_history', 'R5'), { crew_id: 'C1' })));
await t('client sponsor settlement read blocked', assertFails(getDoc(doc(as('rival'), 'sponsor_settlements', 'ADGEM'))));
await t('client sponsor settlement write blocked', assertFails(setDoc(doc(as('rival'), 'sponsor_settlements', 'ADGEM'), { paid_through: new Date() })));

// Public drum tickets: buyer-only too
await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'raffles', 'P1', 'tickets', 'T9'), { uid: 'member', serial: 'T-9' }); });
await t('stranger cannot read a public drum ticket', assertFails(getDoc(doc(as('rival'), 'raffles', 'P1', 'tickets', 'T9'))));
await t('buyer reads own public drum ticket', assertSucceeds(getDoc(doc(as('member'), 'raffles', 'P1', 'tickets', 'T9'))));
console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
