// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/payout.test.mjs"
// Cashout: exact cents, one payout account per AdForge account, referral bounty
// on the recruit's first 5,000 cashed-out coins, and point retraction on delete.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const pay = (uid, data) => fetch('http://127.0.0.1:5001/demo-adforge/us-central1/executePayout', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token(uid)}` }, body: JSON.stringify({ data })
}).then(r => r.json());
const get = async (id) => (await db.collection('users').doc(id).get()).data();

await db.collection('config').doc('platform').set({ construction_phase: false, banned_uids: [] });
await db.collection('users').doc('boss').set({ wallet_balance: 0, referral_points: 15, referral_count: 1 });
await db.collection('users').doc('mid').set({ wallet_balance: 0, referred_by: 'boss', referral_points: 10, referral_count: 1 });
await db.collection('users').doc('recruit').set({ wallet_balance: 9000, referred_by: 'mid' });
await db.collection('users').doc('farm').set({ wallet_balance: 9000 });

let r = await pay('recruit', { method: 'PAYPAL', coinAmount: 3000, destination: 'Me@Example.com' });
t('below 5,000 minimum rejected', !!r.error, JSON.stringify(r));
r = await pay('recruit', { method: 'PAYPAL', coinAmount: 5505, destination: 'me@example.com' });
t('non-multiple of 10 rejected', !!r.error, JSON.stringify(r));
r = await pay('recruit', { method: 'PAYPAL', coinAmount: 5500, destination: ' Me@Example.com ' });
let u = await get('recruit');
t('payout debits wallet and pays bounty once', r.result?.bountyPaid === true && u.wallet_balance === 9000 - 5500 + 1000 && u.bounty_claimed === true, JSON.stringify(r) + JSON.stringify(u));
t('referrer got 1,000', (await get('mid')).wallet_balance === 1000);
const reqs = await db.collection('payout_requests').where('uid', '==', 'recruit').get();
t('request queued in exact cents ($55.00)', reqs.size === 1 && reqs.docs[0].data().payout_cents === 550 && reqs.docs[0].data().destination === 'me@example.com', JSON.stringify(reqs.docs[0]?.data()));

r = await pay('farm', { method: 'PAYPAL', coinAmount: 5000, destination: 'ME@example.com' });
t('same PayPal on a second account rejected', r.error?.status === 'ALREADY_EXISTS' && (await get('farm')).wallet_balance === 9000, JSON.stringify(r));

await db.collection('users').doc('recruit').update({ wallet_balance: 6000 });
r = await pay('recruit', { method: 'PAYPAL', coinAmount: 5000, destination: 'me@example.com' });
t('second cashout: no second bounty', r.result?.bountyPaid === false && (await get('mid')).wallet_balance === 1000, JSON.stringify(r));

// Deleting mid retracts its points from boss (tier 1 = 10, count -1)
await db.collection('users').doc('mid').delete();
await new Promise(res => setTimeout(res, 4000));
const boss = await get('boss');
t('deleting a recruit retracts the referrer\'s points', boss.referral_points === 5 && boss.referral_count === 0, JSON.stringify(boss));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
