// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/clanCharter.test.mjs"
// Manga Charter: unanimous dissolution, unilateral withdrawal + 168h integrity
// warning + severance, and the triple-handshake deed transfer between docked Kings.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { clanIntegritySweep } = require('./lib/clanIntegritySweep.js');

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const call = (fn, uid, data) => fetch(`http://127.0.0.1:5001/demo-adforge/us-central1/${fn}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token(uid)}` }, body: JSON.stringify({ data })
}).then(r => r.json());
const doc = async (c, id) => (await db.collection(c).doc(id).get()).data();

// A clan with one crew per letter; King f<letter>, one member m<letter><clan>; first King holds the deed
const seedClan = async (clanId, crews, extra = {}) => {
  await db.collection('clans').doc(clanId).set({ status: 'ACTIVE', founder_uid: `f${crews[0]}`, member_crews: crews.map(c => clanId + c), activeCrews: crews.length, ...extra });
  for (const c of crews) {
    await db.collection('crews').doc(clanId + c).set({ founder_id: `f${c}`, clan_id: clanId, status: 'ACTIVE' });
    await db.collection('users').doc(`f${c}`).set({ role: 'Founder', crew_id: clanId + c, clan_id: clanId });
    await db.collection('users').doc(`m${c}${clanId}`).set({ role: 'Acolyte', crew_id: clanId + c, clan_id: clanId });
  }
};
await seedClan('K', ['a', 'b', 'c', 'd'], { reached_quorum: true });

let r = await call('clanVoteDissolution', 'fb', { clanId: 'K', vote: true });
t('first YES leaves ballot pending', r.result?.status === 'PENDING', JSON.stringify(r));
r = await call('clanVoteDissolution', 'fc', { clanId: 'K', vote: false });
t('one NO voids the ballot', r.result?.status === 'STABILITY_MAINTAINED' && Object.keys((await doc('clans', 'K')).dissolution_votes).length === 0, JSON.stringify(r));
r = await call('clanVoteDissolution', 'mbK', { clanId: 'K', vote: true });
t('non-King cannot vote', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));

r = await call('clanWithdrawCrew', 'fd', { clanId: 'K' });
let k = await doc('clans', 'K');
t('King withdraws crew unilaterally', r.result?.remainingCrews === 3 && (await doc('crews', 'Kd')).clan_id === null && (await doc('users', 'mdK')).clan_id === null, JSON.stringify(r));
t('drop to 3 starts 168h integrity warning', typeof k.integrity_warning_at === 'number', JSON.stringify(k));
r = await call('clanWithdrawCrew', 'fa', { clanId: 'K' });
t('deed holder must transfer deed before leaving', r.error?.status === 'FAILED_PRECONDITION', JSON.stringify(r));

r = await call('clanDeedAction', 'fa', { clanId: 'K', action: 'OFFER', targetUid: 'fd' });
t('deed cannot go to a King outside the clan', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('clanDeedAction', 'fa', { clanId: 'K', action: 'OFFER', targetUid: 'fb' });
t('holder offers deed to docked King', r.result?.status === 'OFFERED', JSON.stringify(r));
r = await call('clanDeedAction', 'fc', { clanId: 'K', action: 'ACCEPT' });
t('someone else cannot accept', !!r.error, JSON.stringify(r));
r = await call('clanDeedAction', 'fa', { clanId: 'K', action: 'SEAL' });
t('cannot seal before acceptance', !!r.error, JSON.stringify(r));
await call('clanDeedAction', 'fb', { clanId: 'K', action: 'ACCEPT' });
r = await call('clanDeedAction', 'fa', { clanId: 'K', action: 'SEAL' });
k = await doc('clans', 'K');
t('seal moves the deed', r.result?.status === 'SEALED' && k.founder_uid === 'fb' && k.deed_offer === null && k.deed_history.length === 1, JSON.stringify(k));

// 168h pass with no 4th crew → severed
await db.collection('clans').doc('K').update({ integrity_warning_at: Date.now() - 169 * 3600e3 });
await clanIntegritySweep.run({});
k = await doc('clans', 'K');
t('expired integrity window severs the clan', k.status === 'SEVERED' && (await doc('crews', 'Ka')).clan_id === null && (await doc('users', 'maK')).clan_id === null, JSON.stringify(k));

// Unanimous YES dissolves
await seedClan('Q', ['x', 'y']);
await call('clanVoteDissolution', 'fx', { clanId: 'Q', vote: true });
r = await call('clanVoteDissolution', 'fy', { clanId: 'Q', vote: true });
t('unanimous YES dissolves and frees crews', r.result?.status === 'DISSOLVED' && (await doc('crews', 'Qy')).clan_id === null, JSON.stringify(r));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
