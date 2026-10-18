// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/crewDissolution.test.mjs"
// A crew whose 168h decommissioning countdown expires is dissolved: members go
// back to Lone Acolytes, the crew leaves its clan (deed passes on), and an
// aborted countdown is left alone.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { Timestamp } = admin.firestore;
const { crewDissolutionSweep } = require('./lib/crewDissolutionSweep.js');

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const get = async (c, id) => (await db.collection(c).doc(id).get()).data();
const past = Timestamp.fromMillis(Date.now() - 1000);

// Clan K with 4 crews; crew A (deed holder's crew) is dissolving and expired
await db.collection('clans').doc('K').set({ status: 'ACTIVE', founder_uid: 'fA', member_crews: ['A', 'B', 'C', 'D'], activeCrews: 4, reached_quorum: true, dissolution_votes: { fA: true } });
for (const c of ['A', 'B', 'C', 'D']) {
  await db.collection('crews').doc(c).set({ founder_id: `f${c}`, clan_id: 'K', status: c === 'A' ? 'DECOMMISSIONING' : 'ACTIVE', ...(c === 'A' ? { dissolution_expiry: past } : {}) });
  await db.collection('users').doc(`f${c}`).set({ role: 'Founder', crew_id: c, clan_id: 'K' });
}
await db.collection('users').doc('modA').set({ role: 'Mod', crew_id: 'A', clan_id: 'K', clan_role: 'Admin' });
await db.collection('crews').doc('A').collection('signals').doc('s1').set({ content: 'x' });
// Crew Z: countdown aborted (status back to ACTIVE) but a stale expiry would match the query
await db.collection('crews').doc('Z').set({ founder_id: 'fZ', status: 'ACTIVE', dissolution_expiry: past });
await db.collection('users').doc('fZ').set({ role: 'Founder', crew_id: 'Z' });

await crewDissolutionSweep.run({});
const crewA = await get('crews', 'A');
const fA = await get('users', 'fA');
const modA = await get('users', 'modA');
const clan = await get('clans', 'K');
t('crew archived as DISSOLVED', crewA.status === 'DISSOLVED' && crewA.clan_id === null, JSON.stringify(crewA));
t('founder back to Lone Acolyte', fA.role === 'Acolyte' && fA.crew_id === null && fA.clan_id === null, JSON.stringify(fA));
t('member ranks cleared', modA.role === 'Acolyte' && modA.clan_role === null && modA.crew_id === null, JSON.stringify(modA));
t('crew boards purged', (await db.collection('crews').doc('A').collection('signals').get()).empty);
t('deed passes to longest-docked King', clan.founder_uid === 'fB' && clan.deed_history?.[0]?.reason === 'CREW_DISSOLVED', JSON.stringify(clan));
t('clan drops to 3 and starts the 168h clock', clan.activeCrews === 3 && typeof clan.integrity_warning_at === 'number' && !clan.member_crews.includes('A'), JSON.stringify(clan));
t('dissolved King\'s ballot removed', !('fA' in clan.dissolution_votes));
t('aborted countdown is left alone', (await get('crews', 'Z')).status === 'ACTIVE' && (await get('users', 'fZ')).role === 'Founder');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
