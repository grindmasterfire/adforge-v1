import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));

initializeApp({
  projectId: config.projectId,
});

const db = getFirestore(config.firestoreDatabaseId);

async function run() {
  const rafflesRef = db.collection('crews').doc('TEST_CREW_SECURE').collection('raffles');
  const snap = await rafflesRef.get();
  console.log(`Found ${snap.size} raffles in crews/TEST_CREW_SECURE/raffles`);
  snap.forEach(doc => {
    console.log(`Document ID: ${doc.id}`);
    console.log(JSON.stringify(doc.data(), null, 2));
  });
}

run().catch(console.error);
