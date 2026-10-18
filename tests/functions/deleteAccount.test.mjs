// Run from repo root:
// npx firebase-tools emulators:exec --only auth,firestore,functions --project demo-adforge "node tests/functions/deleteAccount.test.mjs"
// Account deletion: confirm word, Founder must hand off first, crew seat and
// alias released, profile + subcollections gone, queued payouts kept.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const call = (fn, uid, data) => fetch(`http://127.0.0.1:5001/demo-adforge/us-central1/${fn}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token(uid)}` }, body: JSON.stringify({ data })
}).then(r => r.json());

await admin.auth().createUser({ uid: 'm1' });
await db.collection('crews').doc('C').set({ founder_id: 'f1', members_count: 2, modmin_count: 1 });
await db.collection('users').doc('f1').set({ crew_id: 'C', role: 'Founder' });
await db.collection('users').doc('m1').set({ crew_id: 'C', role: 'Mod', alias_lower: 'neo', wallet_balance: 5 });
await db.collection('users').doc('m1').collection('transactions').doc('x').set({ delta: 1 });
await db.collection('aliases').doc('neo').set({ uid: 'm1' });
await db.collection('payout_requests').doc('p1').set({ uid: 'm1', status: 'PENDING' });

let r = await call('deleteAccount', 'm1', {});
t('needs the DELETE confirmation', r.error?.status === 'INVALID_ARGUMENT', JSON.stringify(r));
r = await call('deleteAccount', 'f1', { confirm: 'DELETE' });
t('Founder must hand off the crew first', r.error?.status === 'FAILED_PRECONDITION', JSON.stringify(r));
r = await call('deleteAccount', 'm1', { confirm: 'DELETE' });
const crew = (await db.collection('crews').doc('C').get()).data();
t('deleted', r.result?.success === true, JSON.stringify(r));
t('profile and subcollections gone', !(await db.collection('users').doc('m1').get()).exists && (await db.collection('users').doc('m1').collection('transactions').get()).empty);
t('crew seat + Mod seat released', crew.members_count === 1 && crew.modmin_count === 0, JSON.stringify(crew));
t('alias released', !(await db.collection('aliases').doc('neo').get()).exists);
t('queued payout kept', (await db.collection('payout_requests').doc('p1').get()).exists);
t('sign-in account removed', await admin.auth().getUser('m1').then(() => false, () => true));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
