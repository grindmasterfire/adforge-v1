// Run: npx firebase-tools emulators:exec --only firestore --project demo-adforge "node tests/rules/social.test.mjs firestore.rules"
// Needs: npm i --no-save @firebase/rules-unit-testing@4 firebase@11
// Attacker-style checks: World Wall posts/flags, Breadloop chat, blocks/mutes.
import { readFileSync } from 'fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, addDoc, collection, runTransaction, serverTimestamp, increment, writeBatch } from 'firebase/firestore';

const rules = readFileSync(process.argv[2], 'utf8');
const env = await initializeTestEnvironment({ projectId: 'demo-adforge', firestore: { rules, host: '127.0.0.1', port: 8080 } });

await env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'users', 'u1'), { alias: 'One', role: 'Acolyte', world_wall_signed: true });
  await setDoc(doc(db, 'users', 'u2'), { alias: 'Two', role: 'Acolyte', world_wall_signed: true });
  await setDoc(doc(db, 'users', 'muted'), { alias: 'Mu', role: 'Acolyte', world_wall_signed: true, room_mute_expiry: Date.now() + 3600e3 });
  await setDoc(doc(db, 'users', 'booted'), { alias: 'Bo', role: 'Acolyte', world_wall_signed: true, room_boot_expiry: Date.now() + 3600e3 });
  await setDoc(doc(db, 'users', 'served'), { alias: 'Se', role: 'Acolyte', world_wall_signed: true, room_mute_expiry: Date.now() - 1000 });
  await setDoc(doc(db, 'world_wall', 'MAIN', 'posts', 'P1'), { uid: 'u2', author: 'Two', content: 'hi', flagCount: 9, isVisible: true });
  await setDoc(doc(db, 'users', 'sarge'), { alias: 'Sarge', role: 'Sergeant' });
  await setDoc(doc(db, 'users', 'kn'), { alias: 'Kn', role: 'Acolyte', isKnight: true });
  await setDoc(doc(db, 'b_class_outposts', 'B1'), { name: 'Route' });
  await setDoc(doc(db, 'breadloop_windows', '2026-10-18-01-20', 'seats', 'u1'), { chat_room_id: '2026-10-18-01-20-ROOM-1' });
});

let pass = 0, fail = 0;
const t = async (name, p) => {
  try { await p; pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message?.slice(0, 120)); }
};
const as = (uid) => env.authenticatedContext(uid).firestore();
const post = (over) => ({ author: 'One', uid: 'u1', hash: 'X', mult: '1.00x', content: 'hello',
  timestamp: serverTimestamp(), boardId: 'MAIN', flagCount: 0, isVisible: true, ...over });
// App posts as a batch: the post + a server-time last_chaos_post stamp
const wallPost = (uid, over, stamp = true) => {
  const db = as(uid); const b = writeBatch(db);
  b.set(doc(collection(db, 'world_wall', 'MAIN', 'posts')), post(over));
  if (stamp) b.update(doc(db, 'users', uid), { last_chaos_post: serverTimestamp() });
  return b.commit();
};

// posts
await t('wall post impersonation blocked', assertFails(wallPost('u1', { author: 'Two' })));
await t('wall post pre-flagged/hidden blocked', assertFails(wallPost('u1', { flagCount: -50 })));
await t('wall post wrong board blocked', assertFails(wallPost('u1', { boardId: 'OTHER' })));
await t('wall post without rate stamp blocked', assertFails(wallPost('u1', {}, false)));
await t('wall post with fake 9.99x multiplier blocked', assertFails(wallPost('u1', { mult: '9.99x' })));
await t('muted member cannot post directly', assertFails(wallPost('muted', { author: 'Mu', uid: 'muted' })));
await t('booted member cannot post directly', assertFails(wallPost('booted', { author: 'Bo', uid: 'booted' })));
await t('expired mute posts again', assertSucceeds(wallPost('served', { author: 'Se', uid: 'served', mult: 'MASKED' })));
await t('wall post own allowed', assertSucceeds(wallPost('u1', {})));
await t('second post within 15s blocked (rate limit)', assertFails(wallPost('u1', { content: 'again' })));

// flags
const postRef = (uid) => doc(as(uid), 'world_wall', 'MAIN', 'posts', 'P1');
await t('raw flagCount +1 without record blocked', assertFails(updateDoc(postRef('u1'), { flagCount: increment(1) })));
await t('flag record for someone else blocked', assertFails(setDoc(doc(as('u1'), 'gembot_community_flags', 'P1_u2'), { postId: 'P1', flaggerUid: 'u2' })));
const flagTx = (uid) => { const db = as(uid); return runTransaction(db, async (tx) => {
  tx.update(doc(db, 'world_wall', 'MAIN', 'posts', 'P1'), { flagCount: 10, isVisible: false });
  tx.set(doc(db, 'gembot_community_flags', `P1_${uid}`), { postId: 'P1', boardId: 'MAIN', flaggerUid: uid });
}); };
await t('first flag (10th overall) hides post', assertSucceeds(flagTx('u1')));
const u1db = as('u1');
await t('second flag by same user blocked', assertFails(runTransaction(u1db, async (tx) => {
  tx.update(doc(u1db, 'world_wall', 'MAIN', 'posts', 'P1'), { flagCount: 11 });
  tx.set(doc(u1db, 'gembot_community_flags', 'P1_u1'), { postId: 'P1', flaggerUid: 'u1' });
})));

// breadloop chat
const chat = (uid, room) => collection(as(uid), 'breadloop_chat', room, 'messages');
const msg = (over) => ({ uid: 'u1', alias: 'One', text: 'gm', created_at: serverTimestamp(), ...over });
await t('chat without a seat blocked', assertFails(addDoc(chat('u2', '2026-10-18-01-20-ROOM-1'), msg({ uid: 'u2', alias: 'Two' }))));
await t('chat in another room blocked', assertFails(addDoc(chat('u1', '2026-10-18-01-20-ROOM-2'), msg({}))));
await t('chat impersonation blocked', assertFails(addDoc(chat('u1', '2026-10-18-01-20-ROOM-1'), msg({ alias: 'Two' }))));
await t('seated chat allowed', assertSucceeds(addDoc(chat('u1', '2026-10-18-01-20-ROOM-1'), msg({}))));

// blocks / mutes
await t('own block allowed', assertSucceeds(setDoc(doc(as('u1'), 'users', 'u1', 'blocks', 'u2'), { targetUid: 'u2', timestamp: serverTimestamp() })));
await t('own mute allowed', assertSucceeds(setDoc(doc(as('u1'), 'users', 'u1', 'mutes', 'u2'), { targetUid: 'u2', expiry: Date.now() })));
await t('write into other user blocks blocked', assertFails(setDoc(doc(as('u1'), 'users', 'u2', 'blocks', 'u1'), { targetUid: 'u1', timestamp: serverTimestamp() })));
const mark = (uid, author, role, isKnight, over = {}) => addDoc(collection(as(uid), 'b_class_outposts', 'B1', 'marks'), { uid, author, role, isKnight, intel: 'STABLE SIGNAL', created_at: serverTimestamp(), ...over });
await t('Sergeant can leave a mark', assertSucceeds(mark('sarge', 'Sarge', 'Sergeant', false)));
await t('Knight can leave a mark', assertSucceeds(mark('kn', 'Kn', 'Acolyte', true)));
await t('Acolyte mark blocked', assertFails(mark('u1', 'One', 'Acolyte', false)));
await t('Acolyte posing as Knight blocked', assertFails(mark('u1', 'One', 'Acolyte', true)));
await t('mark in someone else\'s name blocked', assertFails(mark('sarge', 'Kn', 'Sergeant', false)));
await t('oversized mark blocked', assertFails(mark('sarge', 'Sarge', 'Sergeant', false, { intel: 'x'.repeat(141) })));

await env.cleanup();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
