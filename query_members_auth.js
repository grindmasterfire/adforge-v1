import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const db = getFirestore(app);
const auth = getAuth(app);

async function run() {
  console.log("Signing in anonymously...");
  await signInAnonymously(auth);
  console.log("Signed in! UID:", auth.currentUser.uid);

  console.log("Querying users where crew_id == 'TEST_CREW_SECURE' under active security rules...");
  const q = query(collection(db, 'users'), where('crew_id', '==', 'TEST_CREW_SECURE'));
  const snap = await getDocs(q);
  console.log(`Query returned ${snap.size} documents.`);
  snap.forEach(doc => {
    console.log(`- ${doc.id}: alias="${doc.data().alias}", role="${doc.data().role}"`);
  });
}

run().catch(err => {
  console.error("Query failed:", err);
});
