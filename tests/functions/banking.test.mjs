// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/banking.test.mjs"
// End-to-end banking (settleArrears): sponsor-paid gating, clawback voiding,
// power from base coins only, crew production log, and no double-settle.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');

admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { Timestamp } = admin.firestore;

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };

// The functions emulator decodes callable ID tokens without verifying them, so
// an unsigned token for a test uid is enough (never valid against production)
const uid = 'banking-test-user';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const idToken = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ uid, user_id: uid, sub: uid, aud: 'demo-adforge', iss: 'https://securetoken.google.com/demo-adforge', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const bank = () => fetch('http://127.0.0.1:5001/demo-adforge/us-central1/settleArrears', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` }, body: JSON.stringify({ data: {} })
}).then(r => r.json());

const now = Date.now();
const user = db.collection('users').doc(uid);
const tx = user.collection('transactions');
await db.collection('crews').doc('C1').set({ total_power: 0, power_log: [] });
// streak 6 but last Breadloop 3 days ago = Ghost: the streak must count as 0
await user.set({ escrow_balance: 340, wallet_balance: 0, power: 0, streak: 6, last_ritual: Timestamp.fromMillis(now - 3 * 86400e3), referral_points: 0, crew_id: 'C1' });
const esc = (type, delta, ms, extra = {}) => ({ type, delta, ledger_impact: 'ESCROW', settled: false, timestamp: Timestamp.fromMillis(ms), ...extra });
await tx.doc('ADGEM_paid').set(esc('ADGEM_OFFERWALL', 100, now - 2 * 3600e3));
await tx.doc('ADGEM_unpaid').set(esc('ADGEM_OFFERWALL', 100, now));
await tx.doc('BREADLOOP_paid').set(esc('BREADLOOP_WIN', 40, now - 2 * 3600e3));
await tx.doc('BREADLOOP_clawed').set(esc('BREADLOOP_WIN', 50, now - 2 * 3600e3, { reversed: true }));
await tx.doc('forged').set(esc('GIFT', 50, now - 2 * 3600e3));

// Nothing paid yet: banking must move nothing except the clawback
let r = await bank();
let u = (await user.get()).data();
t('no sponsor payment → wallet untouched', u.wallet_balance === 0, JSON.stringify(r));
t('clawed-back entry voided out of escrow', u.escrow_balance === 290 && (await tx.doc('BREADLOOP_clawed').get()).data().voided === true, JSON.stringify(u));

// Raffle wins: one past its 24h hold, one still inside it
await user.update({ pending_winnings: 70 });
await tx.doc('RAFFLE_WIN_old').set({ type: 'RAFFLE_WIN', delta: 50, ledger_impact: 'PENDING', settled: false, release_at: now - 1000, timestamp: Timestamp.fromMillis(now - 25 * 3600e3) });
await tx.doc('RAFFLE_WIN_new').set({ type: 'RAFFLE_WIN', delta: 20, ledger_impact: 'PENDING', settled: false, release_at: now + 3600e3, timestamp: Timestamp.fromMillis(now) });

// AdGem pays through one hour ago; two concurrent bank calls
await db.collection('sponsor_settlements').doc('ADGEM').set({ paid_through: Timestamp.fromMillis(now - 3600e3) });
await db.collection('sponsor_settlements').doc('BREADLOOP').set({ paid_through: Timestamp.fromMillis(now - 3600e3) });
await Promise.all([bank(), bank()]);
u = (await user.get()).data();
const crew = (await db.collection('crews').doc('C1').get()).data();
// Offerwall 100 at 1.0184x (crew base 0.05 / 2.7143) = 101, Breadloop 40 at 1.00x, released raffle win 50 = 191
t('paid entries banked once; bonus on offerwall only; Ghost streak ignored', u.wallet_balance === 191, JSON.stringify(u));
t('power = base offerwall coins only (no Breadloop, no bonus)', u.power === 100, String(u.power));
t('escrow keeps unpaid + unknown-type coins', u.escrow_balance === 150, String(u.escrow_balance));
t('unpaid entry still in escrow', (await tx.doc('ADGEM_unpaid').get()).data().settled === false);
t('forged type never banks', (await tx.doc('forged').get()).data().settled === false);
t('crew production logged once', crew.power_log.length === 1 && crew.power_log[0].power === 100 && crew.total_power === 100, JSON.stringify(crew));
t('Breadloop win banked to wallet', (await tx.doc('BREADLOOP_paid').get()).data().settled === true);
t('raffle win released after 24h, newer one still held', u.pending_winnings === 20 && (await tx.doc('RAFFLE_WIN_new').get()).data().settled === false, String(u.pending_winnings));
const receipts = (await tx.where('ledger_impact', '==', 'WALLET').get()).docs.map(d => d.data().type).sort();
t('two receipts: base + bonus', JSON.stringify(receipts) === '["RAFFLE_WIN","SETTLEMENT","SETTLEMENT_BONUS"]', JSON.stringify(receipts));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
