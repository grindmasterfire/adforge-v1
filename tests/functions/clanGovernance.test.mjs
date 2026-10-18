// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/clanGovernance.test.mjs"
// Clan authority comes from clan seats: bestow allow-list, 180 Law, immunities,
// and the Sergeant's Resurrection Power.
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
const user = async (id) => (await db.collection('users').doc(id).get()).data();
const ok = (r) => r.result?.success === true;

// Clan K: one docked crew C (King "king"); crew Mod "crewmod" has NO clan rank
await db.collection('clans').doc('K').set({ status: 'ACTIVE', founder_uid: 'king' });
await db.collection('crews').doc('C').set({ founder_id: 'king', clan_id: 'K' });
const u = (id, extra) => db.collection('users').doc(id).set({ crew_id: 'C', clan_id: 'K', role: 'Acolyte', ...extra });
await u('king', { role: 'Founder' });
await u('crewmod', { role: 'Mod' });
await u('sarge', { role: 'Sergeant' });
await u('knight', { isKnight: true });
for (let i = 0; i < 6; i++) await u(`a${i}`, {});
// Roster = 11 → commissioned cap floor(11 * 0.4) = 4 (King counts as 1)

let r = await call('clanBootMember', 'crewmod', { clanId: 'K', targetUid: 'a0' });
t('crew rank alone gives no clan boot power', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('clanBestowRank', 'king', { clanId: 'K', targetUid: 'a0', newRole: 'Founder' });
t('arbitrary rank strings rejected', r.error?.status === 'INVALID_ARGUMENT', JSON.stringify(r));
r = await call('clanBestowRank', 'king', { clanId: 'K', targetUid: 'a0', newRole: 'Admin' });
t('King bestows Admin', ok(r) && (await user('a0')).clan_role === 'Admin', JSON.stringify(r));
r = await call('clanBestowRank', 'a0', { clanId: 'K', targetUid: 'a1', newRole: 'Admin' });
t('Admin cannot bestow Admin (peer rank)', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('clanBestowRank', 'a0', { clanId: 'K', targetUid: 'a1', newRole: 'Mod' });
t('Admin bestows Mod', ok(r), JSON.stringify(r));
await call('clanBestowRank', 'king', { clanId: 'K', targetUid: 'a2', newRole: 'Mod' });
r = await call('clanBestowRank', 'king', { clanId: 'K', targetUid: 'a3', newRole: 'Mod' });
t('180 Law: 5th commissioned seat refused at cap 4', r.error?.status === 'RESOURCE_EXHAUSTED', JSON.stringify(r));
r = await call('clanBestowRank', 'king', { clanId: 'K', targetUid: 'a3', newRole: 'Sergeant' });
t('Sergeants are exempt from the cap', ok(r), JSON.stringify(r));

r = await call('clanMuteMember', 'a1', { clanId: 'K', targetUid: 'knight' });
t('Knights are mute-immune', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('clanMuteMember', 'knight', { clanId: 'K', targetUid: 'a4' });
t('Knight can mute a member', ok(r) && (await user('a4')).clan_mute_expiry > Date.now(), JSON.stringify(r));
r = await call('clanBootMember', 'a0', { clanId: 'K', targetUid: 'sarge' });
t('Sergeant cannot be booted', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('clanBootMember', 'a1', { clanId: 'K', targetUid: 'a5' });
t('Mod boots a member', ok(r) && (await user('a5')).clan_id === null, JSON.stringify(r));
r = await call('clanRestoreMember', 'a4', { clanId: 'K', targetUid: 'a5' });
t('only Sergeants/Kings can resurrect', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('clanRestoreMember', 'sarge', { clanId: 'K', targetUid: 'a5' });
t('Sergeant resurrects the booted member', ok(r) && (await user('a5')).clan_id === 'K', JSON.stringify(r));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
