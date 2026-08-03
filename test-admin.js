import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));

initializeApp({
  projectId: firebaseConfig.projectId
});

const db = getFirestore();

async function main() {
  console.log("Reading crews/TEST_CREW_SECURE with admin SDK...");
  try {
    const docRef = db.collection('crews').doc('TEST_CREW_SECURE');
    const snap = await docRef.get();
    if (snap.exists) {
      console.log("Document found!");
      console.log(JSON.stringify(snap.data(), null, 2));
    } else {
      console.log("Document does not exist!");
    }
  } catch (err) {
    console.error("Error reading with admin:", err);
  }
}

main();
