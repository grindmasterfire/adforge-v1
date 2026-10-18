// Run from repo root:
// npx firebase-tools emulators:exec --only firestore --project demo-adforge "node tests/functions/raffleClose.test.mjs"
// A draw holds the jackpot 24h (pending_winnings), never straight to the wallet,
// and clan drums close even when no public drum expired.
import { createRequire } from 'module';
const require = createRequire(new URL('../../functions/package.json', import.meta.url));
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'demo-adforge' });
const db = admin.firestore();
const { closeRaffle } = require('./lib/raffleClose.js');

let pass = 0, fail = 0;
const t = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : detail); };
const past = Date.now() - 60e3;

await db.collection('users').doc('w1').set({ wallet_balance: 0, pending_winnings: 0 });
await db.collection('users').doc('w2').set({ wallet_balance: 0, pending_winnings: 0 });
// Only a clan drum has expired: it must still be drawn
await db.collection('clan_raffles').doc('CLN').set({ status: 'ACTIVE', end_time: past, pool: 100, name: 'Clan drum', clan_id: 'K1' });
await db.collection('clan_raffles').doc('CLN').collection('tickets').doc('t1').set({ uid: 'w1', serial: 'T-AAA' });

await closeRaffle.run({});
let drum = (await db.collection('clan_raffles').doc('CLN').get()).data();
let w1 = (await db.collection('users').doc('w1').get()).data();
t('clan drum drawn with no public drum expiring', drum.status === 'CLOSED', drum.status);
t('jackpot (75) held, wallet untouched', w1.pending_winnings === 75 && w1.wallet_balance === 0, JSON.stringify(w1));
const entry = (await db.collection('users').doc('w1').collection('transactions').doc('RAFFLE_WIN_CLN').get()).data();
t('held entry releases in ~24h', entry.ledger_impact === 'PENDING' && entry.release_at > Date.now() + 23 * 3600e3, JSON.stringify(entry));

await db.collection('raffles').doc('PUB').set({ status: 'TURNING', end_time: past, pool: 200, name: 'Public drum' });
await db.collection('raffles').doc('PUB').collection('tickets').doc('t1').set({ uid: 'w2', serial: 'T-BBB' });
await closeRaffle.run({});
const w2 = (await db.collection('users').doc('w2').get()).data();
t('public jackpot (150) held, wallet untouched', w2.pending_winnings === 150 && w2.wallet_balance === 0, JSON.stringify(w2));

const pub = (await db.collection('raffles').doc('PUB').get()).data();
const dw = (await db.collection('draw_winners').doc('raffles_PUB').get()).data();
t('drum doc names no winner; private record does', !('winner_uid' in pub) && pub.winning_ticket_hash === 'T-BBB' && dw?.uid === 'w2', JSON.stringify(pub) + JSON.stringify(dw));
const posts = (await db.collection('world_wall').doc('CULT').collection('posts').get()).docs.map(d => d.data());
t('win announced as a real /CULT/ post', posts.some(p => p.uid === 'GEMBOT' && p.content.includes('T-BBB') && p.isVisible === true), JSON.stringify(posts));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
