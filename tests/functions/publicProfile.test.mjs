// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/publicProfile.test.mjs"
// public_profiles/{uid} mirrors only the allow-listed fields and follows deletes.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const pub = () => db.collection('public_profiles').doc('p1').get();
const waitFor = async (pred) => { for (let i = 0; i < 40; i++) { const s = await pub(); if (pred(s)) return s; await new Promise(r => setTimeout(r, 250)); } return pub(); };

await db.collection('users').doc('p1').set({ alias: 'Neo', power: 5, crew_id: 'C', wallet_balance: 777, escrow_balance: 9, gem_contact_type: 'BAD_ACTOR', payout_destination: 'x@y.z' });
let s = await waitFor(x => x.exists);
const d = s.data() || {};
t('public fields mirrored', d.alias === 'Neo' && d.power === 5 && d.crew_id === 'C', JSON.stringify(d));
t('private fields never mirrored', !('wallet_balance' in d) && !('escrow_balance' in d) && !('gem_contact_type' in d) && !('payout_destination' in d), JSON.stringify(d));
await db.collection('users').doc('p1').update({ power: 6 });
s = await waitFor(x => x.data()?.power === 6);
t('updates follow', s.data()?.power === 6);
await db.collection('users').doc('p1').delete();
s = await waitFor(x => !x.exists);
t('delete follows', !s.exists);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
