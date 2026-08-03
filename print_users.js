import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc } from 'firebase/firestore';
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

  // Let's get the users document for this anonymous user
  const userDocRef = doc(db, 'users', auth.currentUser.uid);
  const userDoc = await getDoc(userDocRef);
  if (userDoc.exists()) {
    console.log("CurrentUser document in Firestore:", JSON.stringify(userDoc.data(), null, 2));
  } else {
    console.log("CurrentUser document does not exist in Firestore.");
  }

  // Also query crews to see what crews are in the registry
  console.log("Querying crews...");
  const crewsSnap = await getDocs(collection(db, 'crews'));
  console.log(`Crews in database: ${crewsSnap.size}`);
  crewsSnap.forEach(doc => {
    console.log(`Crew ID: ${doc.id} | data:`, JSON.stringify(doc.data()));
  });
  
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
