import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const db = getFirestore(app);
const auth = getAuth(app);

async function run() {
  console.log("Signing in anonymously...");
  await signInAnonymously(auth);
  console.log("Signed in anonymously! UID:", auth.currentUser.uid);

  console.log("Querying all users...");
  const usersSnap = await getDocs(collection(db, 'users'));
  console.log(`Users in database: ${usersSnap.size}`);
  usersSnap.forEach(doc => {
    console.log(`User ID: ${doc.id} | data:`, JSON.stringify(doc.data()));
  });
}

run().catch(console.error);
