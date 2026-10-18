/**
 * UNIT 18.1: RAFFLE DRUMS HUB (MOBILE-ONLY INTEGRATION)
 * Protocol: Clean, flexible, responsive layout container.
 * Updated: Removed legacy desktop max-width constraints on the inner wrapper.
 */
import React, { useState, useEffect, useMemo } from 'react';
import RoomShell from './RoomShell';
import { useBrain } from '../logic/brainfile';
// Import db reference and handleFirestoreError utility
import { db, callFunction } from '../logic/firebase';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { RaffleData, RaffleType } from './Raffles/constants';
import { RaffleMarketplace } from './Raffles/RaffleMarketplace';
import { RaffleInventory } from './Raffles/RaffleInventory';
import { SeederForge } from './Raffles/SeederForge';
// Import GembotIntelCard and fetchClosedRaffles helper to maintain the 250-line hard cap
import { GembotIntelCard } from './Raffles/GembotIntelCard';
import { fetchClosedRaffles } from './Raffles/fetchClosedRaffles';
import { useUserRaffleTickets } from './Raffles/useUserRaffleTickets';

type Tab = 'HALL' | 'MARKET';

const Raffles: React.FC = () => {
  const { acolyte, clearCelebration } = useBrain();
  const [activeTab, setActiveTab] = useState<Tab>('MARKET');
  const [isSeeding, setIsSeeding] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [highlightRaffleId, setHighlightRaffleId] = useState<string | null>(null);
  
  const handleTicketTunnel = (drumId: string) => {
    setHighlightRaffleId(drumId);
    setActiveTab('MARKET');
  };
  
  const [raffles, setRaffles] = useState<RaffleData[]>([]);

  const tickets = useUserRaffleTickets(acolyte?.uid);

  // Count owned tickets per drumId — no new subscriptions, derived from live ticket feed
  const ownedByDrum = useMemo(() => {
    const map = new Map<string, number>();
    tickets.forEach(t => map.set(t.drumId, (map.get(t.drumId) || 0) + 1));
    return map;
  }, [tickets]);

  // Merge owned count into each raffle so DrumMonitor odds + jackpot ticker reflect reality
  const rafflesWithOwned = useMemo(() =>
    raffles.map(r => ({ ...r, owned: ownedByDrum.get(r.id) || 0 })),
  [raffles, ownedByDrum]);

  // Store closed histories of user-attended raffle drums
  const [history, setHistory] = useState<RaffleData[]>([]);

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
      setHistory(results); // an empty result clears stale history too
    };

    // Execute the transaction loop
    loadHistory();
  }, [activeTab, acolyte?.uid]); // Evaluate only when activeTab or user identity switches

  useEffect(() => {
    return () => {
      if (acolyte?.hasWinningCelebration) clearCelebration();
    };
  }, [acolyte?.hasWinningCelebration, clearCelebration]); // clearCelebration added — omitting stable callbacks still triggers exhaustive-deps lint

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
          tier: d.type === 'CAPPED' || d.type === 'DAILY_UNCAPPED' ? 'ORANGE' : // 'CAPPED' is correct — 'DAILY_CAPPED' is not a valid RaffleType
                d.type === 'WEEKLY' ? 'WHITE' :
                d.type === 'MEGA_21' ? 'RED' :
                d.type === 'PRIVATE_MONTHLY' ? 'GOLD' : 'ORANGE',
          owned: 0,
          isRoyalty: !!isRoy,
          status: d.status,
        };
      });
      setRaffles(live); // Unconditional — empty snapshot correctly clears stale list
    });
    return () => unsubscribe();
  }, []);

  const handleJoin = async (id: string, qty: number) => {
    if (!acolyte) return;
    setIsJoining(true);
    setErrorMessage(null);
    try {
      // Use callFunction (Firebase SDK callable) — consistent with all other
      // function calls; handles auth token injection and error unwrapping automatically.
      await callFunction('joinRaffle', { raffleId: id, quantity: qty });
      setIsJoining(false);
    } catch (err: any) {
      setIsJoining(false);
      setErrorMessage(err.message || 'Failed to join raffle. Please try again.');
    }
  };

  // Ref guard: a second tap while the first seed is in flight is ignored
  const seedingRef = React.useRef(false);
  const handleSeedExecute = async (name: string, price: number, type: RaffleType, stake: number) => {
    if (!acolyte || seedingRef.current) return;
    seedingRef.current = true;
    setErrorMessage(null);
    try {
      await callFunction('seedRaffle', { name, price, type, stake });
      setIsSeeding(false);
    } catch (err: any) {
      setIsSeeding(false);
      setErrorMessage(err.message || 'Failed to start drum. Please try again.');
    } finally {
      seedingRef.current = false;
    }
  };

  return (
    <RoomShell title="RAFFLES">
      <div className="flex flex-col h-full">
        {/* ROOM TABS */}
        <div className="flex border-b border-white/5 bg-black/40 shrink-0">
          <button 
            onClick={() => setActiveTab('MARKET')}
            className={`flex-1 py-6 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${activeTab === 'MARKET' ? 'bg-[#FF5E00] text-white shadow-lg' : 'text-white/75 hover:text-white'}`}
          >
            RAFFLES
          </button>
          <button 
            onClick={() => setActiveTab('HALL')}
            className={`flex-1 py-6 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${activeTab === 'HALL' ? 'bg-[#FFD700] text-black shadow-lg' : 'text-white/75 hover:text-white'}`}
          >
            RAFFLE HALL
          </button>
        </div>

        {/* ROOM CONTENT */}
        <div className="flex-1 overflow-y-auto px-4 pt-10 pb-8 custom-scrollbar">
          {/* Mobile-only layout optimization: removed legacy desktop max-width constraint to prevent horizontal clipping */}
          <div className="w-full">
            {/* Visible failure feedback — was silent console.error only, no user-facing signal */}
            {errorMessage && (
              <div className="mb-6 bg-[#D32F2F]/20 border border-[#D32F2F]/40 rounded-[8px] p-4 flex justify-between items-center gap-4">
                <p className="text-[11px] text-[#D32F2F] font-black uppercase tracking-wide">{errorMessage}</p>
                <button
                  onClick={() => setErrorMessage(null)}
                  className="text-[9px] text-white/75 hover:text-white uppercase font-black tracking-widest shrink-0"
                >
                  DISMISS
                </button>
              </div>
            )}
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
                {/* isJoining blocks double-submission while a join request is in flight */}
                <div className={isJoining ? 'opacity-50 pointer-events-none transition-opacity' : 'transition-opacity'}>
                  <RaffleMarketplace
                    raffles={rafflesWithOwned}
                    onJoin={handleJoin}
                    highlightId={highlightRaffleId}
                    onHighlightConsumed={() => setHighlightRaffleId(null)}
                  />
                </div>

                {/* GEMBOT INTEL CARD SOLDER - RENDER ENCAPSULATED ASSET */}
                <GembotIntelCard />
              </>
            ) : (
              <RaffleInventory
                tickets={tickets}
                history={history}
                raffles={rafflesWithOwned}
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