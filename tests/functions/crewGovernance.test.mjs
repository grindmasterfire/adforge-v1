// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/crewGovernance.test.mjs"
// Crew ranks: bestow allow-list + rank order + 40% cap (Bug #50), no hand-made
// Knights/Bannermen, officers act only downward, boot leaves the clan, RESTORE works.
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

// Crew C (in clan K): Founder f, Admin ad, Sergeant sg, Knight-flag kn, 4 Acolytes → 8 members, cap floor(3.2)=3
await db.collection('crews').doc('C').set({ founder_id: 'f', clan_id: 'K', members_count: 8, modmin_count: 2 });
const u = (id, extra) => db.collection('users').doc(id).set({ crew_id: 'C', clan_id: 'K', role: 'Acolyte', ...extra });
await u('f', { role: 'Founder' }); await u('ad', { role: 'Admin' }); await u('sg', { role: 'Sergeant' });
await u('kn', { isKnight: true }); for (const a of ['a1', 'a2', 'a3', 'a4']) await u(a, {});

let r = await call('bestowRank', 'ad', { crewId: 'C', targetUid: 'a1', newRole: 'Founder' });
t('Founder cannot be bestowed', r.error?.status === 'INVALID_ARGUMENT', JSON.stringify(r));
r = await call('bestowRank', 'f', { crewId: 'C', targetUid: 'a1', newRole: 'Knight' });
t('Knight cannot be hand-made (Vanguard only)', r.error?.status === 'INVALID_ARGUMENT', JSON.stringify(r));
r = await call('bestowRank', 'ad', { crewId: 'C', targetUid: 'a1', newRole: 'Admin' });
t('Admin cannot mint a peer Admin', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('bestowRank', 'ad', { crewId: 'C', targetUid: 'f', newRole: 'Acolyte' });
t('Admin cannot demote the Founder', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('bestowRank', 'ad', { crewId: 'C', targetUid: 'a1', newRole: 'Mod' });
t('Admin bestows Mod (3rd of 3 seats)', ok(r) && (await user('a1')).role === 'Mod', JSON.stringify(r));
r = await call('bestowRank', 'f', { crewId: 'C', targetUid: 'a2', newRole: 'Mod' });
t('40% cap: 4th commissioned seat refused', r.error?.status === 'RESOURCE_EXHAUSTED', JSON.stringify(r));
r = await call('bestowRank', 'f', { crewId: 'C', targetUid: 'a1', newRole: 'Acolyte' });
const a1 = await user('a1');
t('demote to Acolyte is a demotion, not a Knight', ok(r) && a1.role === 'Acolyte' && a1.isKnight !== true, JSON.stringify(a1));
r = await call('bestowRank', 'f', { crewId: 'C', targetUid: 'kn', newRole: 'Mod' });
t('bestow keeps the Vanguard flag', ok(r) && (await user('kn')).isKnight === true, JSON.stringify(await user('kn')));

r = await call('crewModAction', 'f', { crewId: 'C', targetUid: 'a2', action: 'BESTOW_KNIGHT' });
t('BESTOW_KNIGHT action is gone', r.error?.status === 'INVALID_ARGUMENT', JSON.stringify(r));
await u('kn2', { isKnight: true });
r = await call('crewModAction', 'kn2', { crewId: 'C', targetUid: 'a3', action: 'MUTE' });
t('Knight (flag) can mute an Acolyte', ok(r) && (await user('a3')).isMuted === true, JSON.stringify(r));
r = await call('crewModAction', 'kn2', { crewId: 'C', targetUid: 'kn', action: 'MUTE' });
t('Knight cannot mute an officer', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
await u('ad2', { role: 'Admin' });
r = await call('crewModAction', 'ad', { crewId: 'C', targetUid: 'ad2', action: 'BOOT' });
t('Admin cannot boot an Admin', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));
r = await call('crewModAction', 'ad', { crewId: 'C', targetUid: 'a4', action: 'BOOT' });
const a4 = await user('a4');
t('boot clears crew and clan', ok(r) && a4.crew_id === null && a4.clan_id === null && a4.booted_from_crew === 'C', JSON.stringify(a4));
r = await call('crewModAction', 'sg', { crewId: 'C', targetUid: 'a4', action: 'RESTORE' });
const back = await user('a4');
t('Sergeant RESTORE brings them back into crew + clan', ok(r) && back.crew_id === 'C' && back.clan_id === 'K' && back.isBooted === false, JSON.stringify(r) + JSON.stringify(back));

// Crew ban: this crew only, never the account-wide raffle ban; banned applicant refused
r = await call('crewModAction', 'f', { crewId: 'C', targetUid: 'a3', action: 'BAN' });
const a3 = await user('a3');
t('ban bars the crew, not the platform', ok(r) && a3.isBanned !== true && a3.banned_from_crews?.includes('C'), JSON.stringify(a3));
await db.collection('crews').doc('C').collection('applications').doc('apB').set({ uid: 'a3' });
r = await call('acceptCrewApplication', 'f', { crewId: 'C', applicationId: 'apB' });
t('banned member cannot be re-accepted', r.error?.status === 'PERMISSION_DENIED', JSON.stringify(r));

// Joining: no lifetime Power rides in; 50-seat cap
await db.collection('users').doc('big').set({ power: 500000 });
await db.collection('crews').doc('C').collection('applications').doc('ap1').set({ uid: 'big' });
const before = (await db.collection('crews').doc('C').get()).data();
r = await call('acceptCrewApplication', 'f', { crewId: 'C', applicationId: 'ap1' });
const after = (await db.collection('crews').doc('C').get()).data();
t('accept: member joins, crew power unchanged', ok(r) && (await user('big')).crew_id === 'C' && (after.total_power || 0) === (before.total_power || 0), JSON.stringify(r) + JSON.stringify(after));
await db.collection('crews').doc('C').update({ members_count: 50 });
await db.collection('users').doc('late').set({ power: 1 });
await db.collection('crews').doc('C').collection('applications').doc('ap2').set({ uid: 'late' });
r = await call('acceptCrewApplication', 'f', { crewId: 'C', applicationId: 'ap2' });
t('51st member refused', r.error?.status === 'RESOURCE_EXHAUSTED', JSON.stringify(r));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
