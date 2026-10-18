// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/profile.test.mjs"
// Alias rules: shape, reserved names, uniqueness (concurrent too), cooldown.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const rename = (uid, alias) => fetch('http://127.0.0.1:5001/demo-adforge/us-central1/updateAlias', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token(uid)}` }, body: JSON.stringify({ data: { alias } })
}).then(r => r.json());

for (const u of ['a', 'b', 'c', 'd']) await db.collection('users').doc(u).set({ alias: `Acolyte_${u}`, alias_lower: `acolyte_${u}` });

t('HTML rejected', !!(await rename('a', '<b>x</b>')).error);
t('too long rejected', !!(await rename('a', 'x'.repeat(21))).error);
t('phone number rejected', !!(await rename('a', '5551234567')).error);
t('reserved name rejected', !!(await rename('a', 'GembotHelper')).error);
let r = await rename('a', 'Firestarter');
t('valid alias accepted', r.result?.success === true, JSON.stringify(r));
t('taken alias (any case) rejected', (await rename('b', 'FIRESTARTER')).error?.status === 'ALREADY_EXISTS');
t('second change within 30 days rejected', (await rename('a', 'Firestarter2')).error?.status === 'FAILED_PRECONDITION');
const [x, y] = await Promise.all([rename('c', 'SameName'), rename('d', 'samename')]);
t('concurrent claim: exactly one wins', [x, y].filter(v => v.result?.success).length === 1, JSON.stringify([x, y]));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
