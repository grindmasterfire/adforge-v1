import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';

// Read firebase configuration
const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));

initializeApp({
  projectId: config.projectId,
});

// Access the specific firestore database using the databaseId from config
const db = getFirestore(config.firestoreDatabaseId);

const crewId = 'TEST_CREW_SECURE';

async function seed() {
  console.log('Starting Firestore Admin seeding...');

  // 1. Seed the crew document
  const crewRef = db.collection('crews').doc(crewId);
  const crewData = {
    name: 'ARCHITECTS_LEGION',
    founder_id: 'ARCHITECT_UID_SECURE',
    handshake_status: 'NULL',
    pending_recipient_id: null,
    expiry: null,
    status: 'ACTIVE',
    members_count: 3,
    total_power: 150000,
    kings_count: 1,
    multiplier: 1.2500,
    manifesto: 'FORGED BY THE ARCHITECT AS A TESTING PARADIGM. EVERY LAYER OF THE STACK IS VETTING REAL-TIME DYNAMICS.',
    emblem: '👑',
    clan_id: null
  };

  console.log('Writing crew document...');
  await crewRef.set(crewData);
  console.log('Crew document written successfully!');

  // 2. Seed mock members in the users collection
  const members = [
    {
      uid: 'MOCK_MEMBER_1',
      data: {
        alias: 'VANGUARD_PRIME',
        role: 'Founder',
        power: 80000,
        sum_stakes: 35000,
        production_24h: 9000,
        crew_id: crewId,
        isBannerman: true,
        isKnight: false,
        isBooted: false,
        isMuted: false,
        is_council: true,
        wallet_balance: 5000,
        escrow_balance: 0,
        streak: 5,
        referral_count: 0,
        crews_forged_total: 1
      }
    },
    {
      uid: 'MOCK_MEMBER_2',
      data: {
        alias: 'SHADOW_OPERATOR',
        role: 'Knight',
        power: 45000,
        sum_stakes: 10000,
        production_24h: 2500,
        crew_id: crewId,
        isBannerman: false,
        isKnight: true,
        isBooted: false,
        isMuted: false,
        is_council: false,
        wallet_balance: 1200,
        escrow_balance: 0,
        streak: 2,
        referral_count: 0,
        crews_forged_total: 0
      }
    },
    {
      uid: 'MOCK_MEMBER_3',
      data: {
        alias: 'CHRONOS_CLERK',
        role: 'Acolyte',
        power: 25000,
        sum_stakes: 5000,
        production_24h: 500,
        crew_id: crewId,
        isBannerman: false,
        isKnight: false,
        isBooted: false,
        isMuted: true,
        is_council: false,
        wallet_balance: 400,
        escrow_balance: 0,
        streak: 1,
        referral_count: 0,
        crews_forged_total: 0
      }
    },
    {
      uid: 'MOCK_MEMBER_4',
      data: {
        alias: 'NEURAL_SENTRY',
        role: 'Council',
        power: 60000,
        sum_stakes: 15000,
        production_24h: 3000,
        crew_id: crewId,
        isBannerman: false,
        isKnight: true,
        isBooted: false,
        isMuted: false,
        is_council: true,
        wallet_balance: 3000,
        escrow_balance: 0,
        streak: 4,
        referral_count: 0,
        crews_forged_total: 0
      }
    },
    {
      uid: 'MOCK_MEMBER_5',
      data: {
        alias: 'VOID_RUNNER',
        role: 'Bannerman',
        power: 30000,
        sum_stakes: 7000,
        production_24h: 1200,
        crew_id: crewId,
        isBannerman: true,
        isKnight: false,
        isBooted: false,
        isMuted: false,
        is_council: false,
        wallet_balance: 800,
        escrow_balance: 0,
        streak: 3,
        referral_count: 0,
        crews_forged_total: 0
      }
    },
    {
      uid: 'MOCK_MEMBER_6',
      data: {
        alias: 'INITIATE_ZERO',
        role: 'Initiate',
        power: 5000,
        sum_stakes: 0,
        production_24h: 0,
        crew_id: crewId,
        isBannerman: false,
        isKnight: false,
        isBooted: false,
        isMuted: false,
        is_council: false,
        wallet_balance: 100,
        escrow_balance: 0,
        streak: 0,
        referral_count: 0,
        crews_forged_total: 0
      }
    }
  ];

  for (const member of members) {
    console.log(`Writing member ${member.uid}...`);
    await db.collection('users').doc(member.uid).set(member.data);
  }
  console.log('All members written successfully!');

  // 3. Seed mock signals in crews/{crewId}/signals
  const signals = [
    {
      id: 'SIGNAL_1',
      data: {
        author: 'VANGUARD_PRIME',
        uid: 'MOCK_MEMBER_1',
        content: 'ARCHITECT_LEGION_INIT: System integrity validated. Undergoing terminal diagnostics.',
        timestamp: Date.now() - 3600000,
        isPrivate: false,
        isEnclave: false
      }
    },
    {
      id: 'SIGNAL_2',
      data: {
        author: 'SHADOW_OPERATOR',
        uid: 'MOCK_MEMBER_2',
        content: 'ENCLAVE_REPORT: Multiplier tracking stabilized at 1.2500x level.',
        timestamp: Date.now() - 1800000,
        isPrivate: true,
        isEnclave: true
      }
    },
    {
      id: 'SIGNAL_3',
      data: {
        author: 'NEURAL_SENTRY',
        uid: 'MOCK_MEMBER_4',
        content: 'SECURE_ENCLAVE_SYNC: Quantum channels encrypted. Monitoring telemetry.',
        timestamp: Date.now() - 600000,
        isPrivate: true,
        isEnclave: true
      }
    }
  ];

  for (const signal of signals) {
    console.log(`Writing signal ${signal.id}...`);
    await db.collection('crews').doc(crewId).collection('signals').doc(signal.id).set(signal.data);
  }
  console.log('All signals written successfully!');

  // 4. Seed mock raffles in crews/{crewId}/raffles
  const raffles = [
    {
      id: 'TEST_RAFFLE_1',
      data: {
        crew_id: crewId,
        name: 'ARCHITECT_APEX_SYNAPSE',
        price: 150,
        pool: 250000,
        tickets: 120,
        members: 3,
        expiry: Math.floor(Date.now() / 1000) + 86400 * 5,
        type: 'CAPPED',
        tier: 'GOLD',
        owned: 12,
        isRoyalty: true,
        isCompleted: false
      }
    },
    {
      id: 'TEST_RAFFLE_2',
      data: {
        crew_id: crewId,
        name: 'CHRONOS_RECKONING_COMPLETED',
        price: 100,
        pool: 100000,
        tickets: 50,
        members: 2,
        expiry: Math.floor(Date.now() / 1000) - 86400 * 2,
        type: 'UNLIMITED',
        tier: 'SILVER',
        owned: 5,
        isRoyalty: false,
        isCompleted: true
      }
    }
  ];

  for (const raffle of raffles) {
    console.log(`Writing raffle ${raffle.id}...`);
    await db.collection('crews').doc(crewId).collection('raffles').doc(raffle.id).set(raffle.data);
  }
  console.log('All raffles written successfully!');

  console.log('Seeding completed successfully!');
}

seed().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
