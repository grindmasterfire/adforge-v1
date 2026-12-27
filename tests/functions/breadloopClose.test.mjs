// Run from repo root:
// npx firebase-tools emulators:exec --only firestore,functions --project demo-adforge "node tests/functions/breadloopClose.test.mjs"
// Breadloop V2 sealed room pays 75/15/10 into escrow, once, and the receipt card fields are present.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { Timestamp } = admin.firestore;
const { closeBreadloopWindow } = require('./lib/breadloopClose.js');

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };

const w = db.collection('breadloop_windows').doc('W1');
await w.set({ status: 'OPEN', pot_coins: 101, seat_count: 1, window_end: Timestamp.fromMillis(Date.now() - 10 * 60e3) });
await w.collection('seats').doc('u1').set({ uid: 'u1', liveness_passed: true });
await db.collection('users').doc('u1').set({ escrow_balance: 0, wallet_balance: 0 });

await Promise.all([closeBreadloopWindow.run({}), closeBreadloopWindow.run({})]);
const win = (await w.get()).data();
const u = (await db.collection('users').doc('u1').get()).data();
t('75/15/10: 101 pot → 76 jackpot, 15 vault, 10 platform', win.prize_coins === 76 && win.platform_coins === 10 && win.vault_coins === 15, JSON.stringify(win));
t('jackpot goes to escrow exactly once', u.escrow_balance === 76 && (u.wallet_balance || 0) === 0, JSON.stringify(u));
const inbox = (await db.collection('users').doc('u1').collection('inbox').get()).docs.map(d => d.data());
t('one receipt with card fields', inbox.length === 1 && inbox[0].amount_won === 76 && inbox[0].name, JSON.stringify(inbox));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
