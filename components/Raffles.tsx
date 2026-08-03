/**
 * UNIT 18.1: RAFFLE DRUMS HUB (MOBILE-ONLY INTEGRATION)
 * Protocol: Clean, flexible, responsive layout container.
 * Updated: Removed legacy desktop max-width constraints on the inner wrapper.
 */
import React, { useState, useEffect } from 'react';
import RoomShell from './RoomShell';
import { useBrain } from '../logic/brainfile';
import { httpsCallable } from 'firebase/functions';
// Import db reference and handleFirestoreError utility
import { db, functions } from '../logic/firebase';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { RaffleData, RaffleType, TicketData } from './Raffles/constants';
import { RaffleMarketplace } from './Raffles/RaffleMarketplace';
import { RaffleInventory } from './Raffles/RaffleInventory';
import { SeederForge } from './Raffles/SeederForge';
// Import GembotIntelCard and fetchClosedRaffles helper to maintain the 250-line hard cap
import { GembotIntelCard } from './Raffles/GembotIntelCard';
import { fetchClosedRaffles } from './Raffles/fetchClosedRaffles';
// Mock data extracted to RafflesMockData.ts to enforce 250-line cap — remove before ship
import { MOCK_RAFFLES, MOCK_TICKETS, MOCK_HISTORY } from './RafflesMockData';

type Tab = 'HALL' | 'MARKET';

const Raffles: React.FC = () => {
  const { acolyte, updateBalanceWithReceipt, clearCelebration } = useBrain();
  const [activeTab, setActiveTab] = useState<Tab>('MARKET');
  const [isSeeding, setIsSeeding] = useState(false);
  const [highlightRaffleId, setHighlightRaffleId] = useState<string | null>(null);
  
  const handleTicketTunnel = (drumId: string) => {
    setHighlightRaffleId(drumId);
    setActiveTab('MARKET');
  };
  
  // TEMP: seeded with MOCK data for visual QA - real Firestore listeners below will overwrite once live data exists
  const [raffles, setRaffles] = useState<RaffleData[]>(MOCK_RAFFLES);

  const [tickets, setTickets] = useState<TicketData[]>(MOCK_TICKETS);
  // Store closed histories of user-attended raffle drums
  const [history, setHistory] = useState<RaffleData[]>(MOCK_HISTORY);

  // Load closed histories for the HALL list dynamically when active tab switches to 'HALL'
  useEffect(() => {
    // If the currently viewed tab is not HALL, or there's no auth UID, skip loading
    if (activeTab !== 'HALL' || !acolyte?.uid) {
      // Return early to save on document read quotas when tab is inactive
      return;
    }

    // Set up async runner to invoke custom fetch utility helper
    const loadHistory = async () => {
      // Call modularized fetchClosedRaffles from the camelCase query helper file
      const results = await fetchClosedRaffles(acolyte.uid);
      // Solder completed unique closed raffles to reactive history state
      if (results.length > 0) setHistory(results);
    };

    // Execute the transaction loop
    loadHistory();
  }, [activeTab, acolyte?.uid]); // Evaluate only when activeTab or user identity switches

  useEffect(() => {
    return () => {
      if (acolyte?.hasWinningCelebration) clearCelebration();
    };
  }, [acolyte?.hasWinningCelebration]);

  useEffect(() => {
    const q = query(
      collection(db, 'raffles'),
      where('status', '==', 'TURNING'),
      orderBy('created_at', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const live: RaffleData[] = snapshot.docs.map((doc) => {
        const d = doc.data();
        const isRoy = d.type === 'PRIVATE_MONTHLY' || (typeof d.type === 'string' && d.type.toUpperCase().includes('ROYALTY'));
        return {
          id: doc.id,
          name: d.name,
          price: d.price,
          pool: d.pool,
          tickets: d.ticketCount,
          members: d.memberCount,
          expiry: d.expiry,
          type: d.type,
          tier: d.type === 'DAILY_CAPPED' || d.type === 'DAILY_UNCAPPED' ? 'ORANGE' : 
                d.type === 'WEEKLY' ? 'BLUE' :
                d.type === 'MEGA_21' ? 'RED' :
                d.type === 'PRIVATE_MONTHLY' ? 'GOLD' : 'ORANGE',
          owned: 0,
          isRoyalty: !!isRoy,
          status: d.status,
        };
      });
      if (live.length > 0) setRaffles(live);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!acolyte?.uid) return;
    const ticketMap = new Map<string, TicketData[]>();
    const unsubscribers: (() => void)[] = [];

    const raffleQuery = query(
      collection(db, 'raffles'),
      where('status', '==', 'TURNING')
    );

    const unsubRaffles = onSnapshot(raffleQuery, (raffleSnap) => {
      unsubscribers.forEach(u => u());
      unsubscribers.length = 0;

      const activeIds = new Set(raffleSnap.docs.map(d => d.id));
      for (const key of ticketMap.keys()) {
        if (!activeIds.has(key)) ticketMap.delete(key);
      }

      raffleSnap.docs.forEach((raffleDoc) => {
        const rData = raffleDoc.data();
        const isRoy = rData.type === 'PRIVATE_MONTHLY' || (typeof rData.type === 'string' && rData.type.toUpperCase().includes('ROYALTY'));
        const ticketQuery = query(
          collection(db, 'raffles', raffleDoc.id, 'tickets'),
          where('uid', '==', acolyte.uid)
        );
        const unsubTicket = onSnapshot(ticketQuery, (ticketSnap) => {
          ticketMap.set(raffleDoc.id, ticketSnap.docs.map((tDoc) => {
            const t = tDoc.data();
            return {
              id: tDoc.id,
              drumId: raffleDoc.id,
              drumName: raffleDoc.data().name,
              status: t.status || 'ACTIVE',
              timestamp: t.timestamp?.toMillis?.() || Date.now(),
              isRoyalty: !!isRoy,
            };
          }));
          const liveTickets = Array.from(ticketMap.values()).flat();
          if (liveTickets.length > 0) setTickets(liveTickets);
        });
        unsubscribers.push(unsubTicket);
      });
    });

    return () => {
      unsubRaffles();
      unsubscribers.forEach(u => u());
    };
  }, [acolyte?.uid]);

  const handleJoin = async (id: string, qty: number) => {
    if (!acolyte) return;
    try {
      const { getAuth } = await import('firebase/auth');
      const token = await getAuth().currentUser?.getIdToken();
      const res = await fetch(
        'https://us-central1-adforgev1.cloudfunctions.net/joinRaffle',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ data: { raffleId: id, quantity: qty } }),
        }
      );
      const result = await res.json();
      if (result.error) throw new Error(result.error.message);
    } catch (err: any) {
      console.error('JOIN_RAFFLE_ERROR:', err.message);
    }
  };

  const handleSeedExecute = async (name: string, price: number, type: RaffleType, stake: number) => {
    if (!acolyte) return;
    try {
      const seedRaffle = httpsCallable(functions, 'seedRaffle');
      await seedRaffle({ name, price, type, stake });
      setIsSeeding(false);
    } catch (err: any) {
      console.error('SEED_RAFFLE_ERROR:', err.message);
    }
  };

  return (
    <RoomShell title="RAFFLES">
      <div className="flex flex-col h-full">
        {/* ROOM TABS */}
        <div className="flex border-b border-white/5 bg-black/40 shrink-0">
          <button 
            onClick={() => setActiveTab('MARKET')}
            className={`flex-1 py-6 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${activeTab === 'MARKET' ? 'bg-[#FF5E00] text-white shadow-lg' : 'text-white/40 hover:text-white'}`}
          >
            RAFFLES
          </button>
          <button 
            onClick={() => setActiveTab('HALL')}
            className={`flex-1 py-6 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${activeTab === 'HALL' ? 'bg-[#FFD700] text-black shadow-lg' : 'text-white/40 hover:text-white'}`}
          >
            RAFFLE HALL
          </button>
        </div>

        {/* ROOM CONTENT */}
        <div className="flex-1 overflow-y-auto px-4 pt-10 pb-8 custom-scrollbar">
          {/* Mobile-only layout optimization: removed legacy desktop max-width constraint to prevent horizontal clipping */}
          <div className="w-full">
            {activeTab === 'MARKET' ? (
              <>
                <div className="flex justify-between items-center mb-10">
                  <h2 className="text-2xl font-black text-white uppercase tracking-widest italic">ACTIVE RAFFLE DRUMS</h2>
                  <button 
                    onClick={() => setIsSeeding(true)}
                    className="bg-[#FF5E00] text-white px-8 py-4 rounded-[12px] text-[10px] font-black uppercase tracking-widest shadow-2xl hover:bg-orange-600 transition-all border-b-4 border-orange-900"
                  >
                    START A NEW DRUM
                  </button>
                </div>
                <RaffleMarketplace 
                  raffles={raffles} 
                  onJoin={handleJoin} 
                  highlightId={highlightRaffleId} 
                  onHighlightConsumed={() => setHighlightRaffleId(null)} 
                />

                {/* GEMBOT INTEL CARD SOLDER - RENDER ENCAPSULATED ASSET */}
                <GembotIntelCard />
              </>
            ) : (
              <RaffleInventory 
                tickets={tickets} 
                history={history} 
                raffles={raffles} 
                onTicketClick={handleTicketTunnel} 
              />
            )}
          </div>
        </div>

        {isSeeding && (
          <SeederForge 
            onClose={() => setIsSeeding(false)} 
            onExecute={handleSeedExecute} 
          />
        )}
      </div>
    </RoomShell>
  );
};

export default Raffles;