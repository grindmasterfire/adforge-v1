import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import path from 'path';

// Load Firebase configuration
const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
if (!fs.existsSync(configPath)) {
  console.error(`Error: firebase-applet-config.json not found at ${configPath}`);
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const projectId = config.projectId || 'adforgev1';
const databaseId = config.firestoreDatabaseId || 'adforge-db';

console.log(`Initializing Admin SDK for Project: ${projectId}, Database: ${databaseId}...`);

// Initialize Firebase App
initializeApp({
  projectId: projectId,
});

const db = getFirestore(databaseId);

async function runSeed() {
  console.log('--- STARTING CLAN SEEDING PROCESS ---');

  // 1. Seed Clan Document at clans/TEST_CLAN_ALPHA
  const clanRef = db.collection('clans').doc('TEST_CLAN_ALPHA');
  const clanData = {
    name: 'Solar Recon Federation',
    founder_id: 'MOCK_MEMBER_1',
    status: 'ACTIVE',
    crews_count: 3,
    sigil: '☀️',
    power: 240000,
    activeCrews: 3,
    vanguardStrength: 45,
    clan_id: 'TEST_CLAN_ALPHA'
  };

  console.log(`Seeding clan document to clans/TEST_CLAN_ALPHA...`);
  await clanRef.set(clanData, { merge: true });

  // 2. Update Member Documents
  const usersToUpdate = [
    {
      uid: 'MOCK_MEMBER_1',
      clan_id: 'TEST_CLAN_ALPHA',
      crew_name: 'Architects Legion',
      clan_role: 'Founder'
    },
    {
      uid: 'MOCK_MEMBER_2',
      clan_id: 'TEST_CLAN_ALPHA',
      crew_name: 'Void Walkers',
      clan_role: 'Knight'
    },
    {
      uid: 'MOCK_MEMBER_3',
      clan_id: 'TEST_CLAN_ALPHA',
      crew_name: 'Architects Legion',
      clan_role: 'Acolyte'
    },
    {
      uid: 'MOCK_MEMBER_4',
      clan_id: 'TEST_CLAN_ALPHA',
      crew_name: 'Neon Heisters',
      clan_role: 'Admin',
      role: 'Admin' // Also fix role: 'Council' -> 'Admin'
    },
    {
      uid: 'MOCK_MEMBER_5',
      clan_id: 'TEST_CLAN_ALPHA',
      crew_name: 'Void Walkers',
      clan_role: 'Bannerman'
    },
    {
      uid: 'MOCK_MEMBER_6',
      clan_id: 'TEST_CLAN_ALPHA',
      crew_name: 'Neon Heisters',
      clan_role: 'Acolyte'
    }
  ];

  for (const update of usersToUpdate) {
    const userRef = db.collection('users').doc(update.uid);
    console.log(`Updating user ${update.uid} inside users collection...`);
    
    // Check if the document exists first to avoid crashing or overwriting unexpectedly
    const docSnap = await userRef.get();
    if (docSnap.exists) {
      const dataToSet = {
        clan_id: update.clan_id,
        crew_name: update.crew_name,
        clan_role: update.clan_role
      };
      if (update.role) {
        dataToSet.role = update.role;
      }
      await docSnap.ref.set(dataToSet, { merge: true });
    } else {
      console.log(`Warning: User document ${update.uid} does not exist in Firestore. Creating new placeholder.`);
      const placeholder = {
        displayName: `Mock Member ${update.uid.split('_').pop()}`,
        email: `mock_${update.uid.toLowerCase()}@example.com`,
        clan_id: update.clan_id,
        crew_name: update.crew_name,
        clan_role: update.clan_role,
        role: update.role || 'Member',
        power: 10000,
        weight: update.clan_role === 'Founder' ? 100 : (update.clan_role === 'Admin' ? 80 : 50)
      };
      await userRef.set(placeholder);
    }
  }

  // 3. Scan and find Anonymous/Dev Current User if any, or provide instructions
  console.log('Scanning users collection to identify local/anonymous dev credentials...');
  try {
    const usersSnapshot = await db.collection('users').get();
    let devUsersFound = 0;
    for (const doc of usersSnapshot.docs) {
      const uData = doc.data();
      // Look for dev/anonymous UIDs which typically are auto-generated strings of length 28 or contain 'grindmasterfire' email
      const isDevEmail = uData.email && uData.email.includes('grindmasterfire');
      const isAnonymizedDev = doc.id.length === 28 && !doc.id.startsWith('MOCK_');
      
      if (isDevEmail || isAnonymizedDev) {
        console.log(`Found active dev user: ID: ${doc.id}, Email: ${uData.email || 'N/A'}`);
        console.log(`Updating dev user to join Solar Recon Federation as Founder...`);
        await doc.ref.set({
          clan_id: 'TEST_CLAN_ALPHA',
          crew_name: 'Architects Legion',
          clan_role: 'Founder',
          role: 'Founder',
          weight: 100
        }, { merge: true });
        devUsersFound++;
      }
    }
    if (devUsersFound === 0) {
      console.log('No active developer/anonymous users found in this project. Please register or sign in on the app first, then run this script to auto-map your credentials, or map your ID manually.');
    }
  } catch (err) {
    console.warn('Could not scan users collection for local dev user:', err.message);
  }

  // 4. Seed Subcollection signals at clans/TEST_CLAN_ALPHA/signal
  const signals = [
    {
      id: 'SIGNAL_1',
      author: 'VANGUARD_PRIME',
      role: 'Founder',
      crew_origin: 'Architects Legion',
      content: 'Solar Recon is live. All crews report status.',
      timestamp: Date.now() - 3600000,
      isEnclave: false,
      eternal_hash: '#K9P2X7L'
    },
    {
      id: 'SIGNAL_2',
      author: 'SHADOW_OPERATOR',
      role: 'Knight',
      crew_origin: 'Void Walkers',
      content: 'Void Walkers docked and active. Multiplier tracking confirmed.',
      timestamp: Date.now() - 1800000,
      isEnclave: false,
      eternal_hash: '#8F92A02'
    },
    {
      id: 'SIGNAL_3',
      author: 'VANGUARD_PRIME',
      role: 'Founder',
      crew_origin: 'Architects Legion',
      content: 'Alliance drums seeded. Check the Hall.',
      timestamp: Date.now() - 600000,
      isEnclave: true,
      eternal_hash: '#K9P2X7L'
    }
  ];

  console.log('Seeding signals into clans/TEST_CLAN_ALPHA/signal...');
  for (const sig of signals) {
    const signalDocRef = db.collection('clans').doc('TEST_CLAN_ALPHA').collection('signal').doc(sig.id);
    const { id, ...signalPayload } = sig;
    await signalDocRef.set(signalPayload, { merge: true });
  }

  console.log('--- CLAN SEEDING COMPLETED SUCCESSFULLY ---');
}

runSeed().catch(err => {
  console.error('Fatal error during seeding execution:', err);
  process.exit(1);
});
