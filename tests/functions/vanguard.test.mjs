// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/vanguard.test.mjs"
// Stake points are recorded by joinRaffle; the daily census ranks by yesterday's stake.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { dailyVanguardCalculation } = require('./lib/vanguard.js');

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const DAY = 86400e3;
const today = Math.floor(Date.now() / DAY);

// 1. A real ticket buy records today's stake at the right weight
const uid = 'vanguard-buyer';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const idToken = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const join = (raffleId, quantity) => fetch('http://127.0.0.1:5001/demo-adforge/us-central1/joinRaffle', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` }, body: JSON.stringify({ data: { raffleId, quantity } })
}).then(r => r.json());
await db.collection('config').doc('platform').set({ banned_uids: [] });
await db.collection('users').doc(uid).set({ wallet_balance: 1000, clan_id: 'K1', crew_id: 'CR1', stake_points: 999, stake_day: today - 1 });
await db.collection('raffles').doc('PUB').set({ status: 'TURNING', price: 10, type: 'DAILY', ticket_count: 1 });
await db.collection('crew_raffles').doc('CRW').set({ status: 'ACTIVE', price: 10, type: 'PRIVATE_MONTHLY', crew_id: 'CR1', ticket_count: 1 });
await db.collection('clan_raffles').doc('CLN').set({ status: 'ACTIVE', price: 10, type: 'DAILY', clan_id: 'K1', ticket_count: 1 });
const r1 = await join('PUB', 4);
let u = (await db.collection('users').doc(uid).get()).data();
t('public buy: 40 coins → 20 points, yesterday\'s stake dropped', u.stake_points === 20 && u.stake_day === today, JSON.stringify(r1) + JSON.stringify(u));
await new Promise(r => setTimeout(r, 5200)); // purchase debounce
await join('CLN', 3);
u = (await db.collection('users').doc(uid).get()).data();
t('clan buy: 30 coins → +30 points', u.stake_points === 50, String(u.stake_points));
await new Promise(r => setTimeout(r, 5200));
await join('CRW', 2);
u = (await db.collection('users').doc(uid).get()).data();
t('crew drum buy: 20 coins → +20 points (private hall, full weight)', u.stake_points === 70, String(u.stake_points));

// 2. Census: clan of 20 → ceil(1) Knight, ceil(3) Bannermen; only yesterday's stakers
await db.collection('clans').doc('C1').set({ status: 'ACTIVE' });
for (let i = 0; i < 20; i++) {
  const staked = i < 6;
  await db.collection('users').doc(`m${i}`).set({ clan_id: 'C1', crew_id: 'X', stake_points: staked ? 100 - i : 500, stake_day: staked ? today - 1 : today - 3, isKnight: i === 19, isBannerman: false });
}
// Leaders in a second clan: a staking Founder and a clan Admin never take a slot
await db.collection('clans').doc('C2').set({ status: 'ACTIVE' });
await db.collection('users').doc('lf').set({ clan_id: 'C2', role: 'Founder', stake_points: 900, stake_day: today - 1 });
await db.collection('users').doc('la').set({ clan_id: 'C2', role: 'Acolyte', clan_role: 'Admin', stake_points: 800, stake_day: today - 1 });
await db.collection('users').doc('lm').set({ clan_id: 'C2', role: 'Acolyte', stake_points: 10, stake_day: today - 1 });
// Solo crew (no clan) of 3 with one staker
await db.collection('crews').doc('S1').set({ status: 'ACTIVE' });
for (let i = 0; i < 3; i++) await db.collection('users').doc(`s${i}`).set({ crew_id: 'S1', stake_points: i === 0 ? 5 : 0, stake_day: today - 1 });
// Outsider who was a Knight yesterday
await db.collection('users').doc('lone').set({ isKnight: true, isBannerman: false });

await dailyVanguardCalculation.run({});
const get = async (id) => (await db.collection('users').doc(id).get()).data();
t('top staker is Knight', (await get('m0')).isKnight === true);
const bann = await Promise.all([1, 2, 3].map(i => get(`m${i}`)));
t('next three are Bannermen', bann.every(b => b.isBannerman === true && !b.isKnight));
t('5th staker gets nothing (slots full)', (await get('m4')).isBannerman === false && (await get('m4')).isKnight === false);
t('big but stale stake (3 days old) ranks nothing', (await get('m10')).isBannerman === false && (await get('m10')).isKnight === false);
t('yesterday\'s Knight without a new stake is stripped', (await get('m19')).isKnight === false);
t('solo crew census works', (await get('s0')).isKnight === true && (await get('s1')).isKnight !== true, JSON.stringify([await get('s0'), await get('s1')]));
t('Founder and clan Admin excluded; the Acolyte takes Knight', (await get('lf')).isKnight !== true && (await get('la')).isKnight !== true && (await get('lm')).isKnight === true);
t('outsider Knight stripped', (await get('lone')).isKnight === false);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
