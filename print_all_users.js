import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const db = getFirestore(app);
const auth = getAuth(app);

async function run() {
  await signInAnonymously(auth);
  console.log("Logged in anonymously. Querying all users...");
  const usersSnap = await getDocs(collection(db, 'users'));
  console.log(`Total users in Firestore: ${usersSnap.size}`);
  usersSnap.forEach(doc => {
    const data = doc.data();
    console.log(`User ID: ${doc.id} | alias: ${data.alias} | crew_id: ${data.crew_id} | role: ${data.role} | power: ${data.power}`);
  });
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
