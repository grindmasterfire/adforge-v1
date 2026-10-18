// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/streak.test.mjs"
// The streak only moves on a server-recorded Breadloop liveness pass, once per UTC day.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');

admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { Timestamp } = admin.firestore;

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };

// Unsigned test token — the functions emulator does not verify callable tokens
const uid = 'streak-test-user';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const idToken = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const call = (name, data) => fetch(`http://127.0.0.1:5001/demo-adforge/us-central1/${name}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` }, body: JSON.stringify({ data })
}).then(async r => { try { return await r.json(); } catch { return { error: { status: r.status } }; } });

const now = Date.now();
const user = db.collection('users').doc(uid);
// Yesterday's session, streak 2 → today's pass should make it 3
await user.set({ streak: 2, last_ritual: Timestamp.fromMillis(now - 86400e3) });
const seatWindow = async (id) => {
  const w = db.collection('breadloop_windows').doc(id);
  await w.set({ status: 'OPEN', window_end: Timestamp.fromMillis(now - 120e3) });
  await w.collection('seats').doc(uid).set({ uid, liveness_passed: false });
};
await seatWindow('W1');
await seatWindow('W2');

const r = await call('recordRitual', {});
t('client check-in endpoint is gone', !!r.error, JSON.stringify(r));

await Promise.all([call('recordLivenessPassed', { windowId: 'W1' }), call('recordLivenessPassed', { windowId: 'W1' })]);
let u = (await user.get()).data();
t('liveness pass advances streak 2 → 3', u.streak === 3, String(u.streak));
const receipts = await user.collection('transactions').where('type', '==', 'AMOE_TICKET').get();
t('concurrent repeat writes one AMOE receipt', receipts.size === 1, String(receipts.size));

await call('recordLivenessPassed', { windowId: 'W2' });
u = (await user.get()).data();
t('second session same day does not add again', u.streak === 3, String(u.streak));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
