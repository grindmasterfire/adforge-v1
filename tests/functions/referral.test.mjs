// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/referral.test.mjs"
// registerReferral credits 10/5/3/2 up four tiers, only at signup; deleting the
// recruit takes the points and headcounts back.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { Timestamp } = admin.firestore;

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const call = (fn, uid, data) => fetch(`http://127.0.0.1:5001/demo-adforge/us-central1/${fn}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token(uid)}` }, body: JSON.stringify({ data })
}).then(r => r.json());
const user = async (id) => (await db.collection('users').doc(id).get()).data();
const now = Timestamp.now();

// Chain: a4 <- a3 <- a2 <- a1 ; new recruit r joins with a1's code
const chain = { a4: null, a3: 'a4', a2: 'a3', a1: 'a2' };
for (const [id, parent] of Object.entries(chain)) {
  await db.collection('users').doc(id).set({ referral_code: id.toUpperCase().padEnd(8, 'X'), referred_by: parent, referral_points: 0, referral_count: 0, created_at: now });
}
await db.collection('users').doc('r').set({ referral_code: 'RXXXXXXX', created_at: now });
await db.collection('users').doc('old').set({ referral_code: 'OLDXXXXX', created_at: Timestamp.fromMillis(Date.now() - 3 * 86400e3) });

let r = await call('registerReferral', 'r', { referrerCode: 'A1XXXXXX' });
const pts = await Promise.all(['a1', 'a2', 'a3', 'a4'].map(user));
t('10/5/3/2 credited up the chain', pts.map(p => p.referral_points).join() === '10,5,3,2', JSON.stringify(r) + JSON.stringify(pts));
t('direct count + deep headcounts', pts[0].referral_count === 1 && pts[1].network_t2_count === 1 && pts[2].network_t3_count === 1 && pts[3].network_t4_count === 1, JSON.stringify(pts));
r = await call('registerReferral', 'r', { referrerCode: 'A2XXXXXX' });
t('second claim refused', r.error?.status === 'ALREADY_EXISTS', JSON.stringify(r));
r = await call('registerReferral', 'old', { referrerCode: 'A1XXXXXX' });
t('established account cannot attach later', r.error?.status === 'FAILED_PRECONDITION', JSON.stringify(r));

await db.collection('users').doc('r').delete();
let back;
for (let i = 0; i < 40; i++) { back = await Promise.all(['a1', 'a4'].map(user)); if (back[1].referral_points === 0) break; await new Promise(res => setTimeout(res, 250)); }
t('delete retracts points and headcounts', back[0].referral_points === 0 && back[0].referral_count === 0 && back[1].referral_points === 0 && back[1].network_t4_count === 0, JSON.stringify(back));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
