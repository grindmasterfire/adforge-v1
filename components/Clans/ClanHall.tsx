import React, { useState, useEffect } from 'react';
import { ClanData, MirroredPool } from './constants';
import { ClanRaffleCard } from './ClanRaffleCard';
import { collection, query, where, limit, getDocs, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

interface ClanHallProps {
  clan: ClanData;
  viewerWeight: number;
  onJoinRaffle: (id: string, qty: number) => Promise<void> | void;
}

/**
 * ClanHall Component
 * 
 * Renders the primary interface for the active clan alliance economy.
 * Displays available active mirrored raffle drums (pools) loaded from Firestore
 * and historic settlement logs.
 * 
 * Data Flow & Security:
 * - Watches active alliance drums matching the current clan ID in real-time via Firestore listeners.
 * - Retrieves historic settlement records in a single one-time query fetch.
 * - Joining/staking a raffle (via onJoinRaffle) delegates financial operations
 *   to secure, server-side Cloud Functions to protect database integrity.
 */
const ClanHall: React.FC<ClanHallProps> = ({ clan, viewerWeight, onJoinRaffle }) => {
  // Unit 11.6 stability check. Federation rules require a crew/member count of at least 4 units 
  // to maintain stable alliance density.
  const isBelowCriticalMass = clan.crews_count < 4;

  const [mirrors, setMirrors] = useState<MirroredPool[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Live real-time query on active alliance drums for this clan
  useEffect(() => {
    if (!clan.id) {
      setMirrors([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const q = query(
      collection(db, 'clan_raffles'),
      where('clan_id', '==', clan.id),
      where('status', '==', 'ACTIVE')
    );

    // Subscribes to the 'clan_raffles' collection to stream active drums in real-time.
    // The client handles empty lists gracefully, displaying a native message without any 
    // mock data fallback loops to ensure database authenticity.
    const unsub = onSnapshot(q, (snapshot) => {
      const loaded: MirroredPool[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: data.name || 'Unknown Drum',
          price: typeof data.price === 'number' ? data.price : 100,
          pool: typeof data.pool === 'number' ? data.pool : 0,
          // Server writes ticketCount/ticket_count and memberCount (raffle.ts)
          tickets: Number(data.ticketCount ?? data.ticket_count ?? 0),
          members: Number(data.memberCount ?? 0),
          expiry: typeof data.expiry === 'number' ? data.expiry : Date.now() + 744 * 3600000,
          type: (data.type as any) || 'CAPPED',
          tier: (data.tier as any) || 'ORANGE',
          owned: typeof data.owned === 'number' ? data.owned : 0,
          isRoyalty: !!data.isRoyalty,
          mirror_type: data.mirror_type || 'COMMON_ALLIANCE_DRUM',
          is_alliance_exclusive: typeof data.is_alliance_exclusive === 'boolean' ? data.is_alliance_exclusive : true
        };
      });

      setMirrors(loaded);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'clan_raffles');
    });

    return () => {
      unsub();
    };
  }, [clan.id]);

  // One-time query limit 5 of historic settlements
  useEffect(() => {
    if (!clan.id) return;

    // Executes a one-time query against the 'clan_raffle_history' collection to fetch the 5 latest completed settlements.
    // This is designed as a one-time fetch rather than a live listener to minimize unnecessary database reads.
    const fetchHistory = async () => {
      try {
        const histQ = query(
          collection(db, 'clan_raffle_history'),
          where('clan_id', '==', clan.id),
          limit(5)
        );
        const snap = await getDocs(histQ);
        const items = snap.docs.map(docSnap => {
          const data = docSnap.data();
          return {
            drum: data.drum || 'Unknown Drum',
            hash: data.hash || docSnap.id,
            jackpot: typeof data.jackpot === 'number' ? data.jackpot : 0
          };
        });

        // Real-world empty state with zero fallback arrays.
        // Documented: Mock data fallbacks are strictly forbidden to ensure application trust.
        setHistory(items);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'clan_raffle_history');
      }
    };

    fetchHistory();
  }, [clan.id]);

  return (
    /* Bounded height and scrolling overflow to support historic settlement lists and avoid content clipping within the parent flex-1 context */
    <div className="flex flex-col gap-10 font-mono pb-20 animate-in fade-in duration-700 h-full min-h-0 overflow-y-auto no-scrollbar" id="clans-hall-scrollbox">
      
      {/* 
        INTEGRITY MONITOR (Unit 11.6)
        Layout optimized for 375px screens: Changing from side-by-side (flex justify-between items-center with p-8)
        to vertical stacking (flex flex-col gap-3 p-5) prevents text overflow/overlap.
        Math at 375px screen width: 375px - 40px (padding 20px * 2) = 335px width, which is too narrow for two 
        large inline text blocks. Stacking vertically grants the full width to each text node.
      */}
      <div className={`p-5 border-2 rounded-[12px] flex flex-col gap-3 bg-black/40 ${isBelowCriticalMass ? 'border-[#D32F2F] shadow-[0_0_30px_rgba(211,47,47,0.2)]' : 'border-white/5 shadow-2xl'}`}>
        <div className="flex flex-col gap-1">
          <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-white/75 italic">Alliance Stability Monitor</h4>
          <span className={`text-sm font-black uppercase ${isBelowCriticalMass ? 'text-[#D32F2F] animate-pulse' : 'text-green-500'}`}>
            {isBelowCriticalMass ? 'Critical Mass Failure: fewer than 4 units docked' : 'Federation Stable'}
          </span>
        </div>
        <div className="flex flex-col items-start">
          <span className="text-[10px] text-white/60 font-black uppercase tracking-widest italic">Persistent Stake Law:</span>
          <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-widest animate-pulse">Account Bound Stakes: Active</span>
        </div>
      </div>

      {/* ALLIANCE MARKETPLACE (744H Law Enforced) */}
      {mirrors.length === 0 ? (
        <div className="p-8 border border-dashed border-white/10 rounded-[12px] bg-black/40 text-center text-white/75 italic text-sm">
          No active alliance drums online
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {mirrors.map(m => (
            <ClanRaffleCard 
              key={m.id} 
              raffle={m} 
              viewerWeight={viewerWeight}
              currentTime={currentTime}
              onJoin={onJoinRaffle} 
            />
          ))}
        </div>
      )}

      {/* SETTLEMENT LOGS (Forensic Hashes Only) */}
      <div className="flex flex-col gap-4" id="clan-settlement-logs">
        <h4 className="text-[11px] font-black text-white/65 uppercase tracking-[0.6em] px-2 italic">Alliance Settlement Logs</h4>
        <div className="flex flex-col border border-white/5 rounded-[12px] overflow-hidden bg-[#101014]/60 shadow-inner">
          {history.length === 0 ? (
            <div className="p-8 text-center text-[10px] text-white/75 italic">
              No settlement records yet.
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-white/5">
              {/*
                Settlement logs table - 375px visual optimization:
                A 3-column layout at 375px width (375px / 3 cols = ~125px per column) is insufficient to hold 
                an 18-character forensic hash string without severe wrapping/overflow.
                Instead, we structure each settlement record as a clean vertical stack (card rows), giving 
                full width to the forensic hash and labels.
              */}
              {history.map((h, i) => (
                <div key={i} className="flex flex-col gap-1 p-4 text-[10px] hover:bg-white/[0.02] transition-all border-b border-white/5 last:border-0">
                  <div className="flex justify-between">
                    <span className="text-white/75 uppercase font-bold text-[8px]">Drum</span>
                    <span className="text-white font-black uppercase">{h.drum}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/75 uppercase font-bold text-[8px]">Winning Hash</span>
                    <span className="text-[#FFD600] font-mono font-bold tracking-widest">{h.hash}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/75 uppercase font-bold text-[8px]">Jackpot</span>
                    <span className="text-[#FFF200] font-black">{(h.jackpot || 0).toLocaleString()} COINS</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BYLAWS NODES (Unit 11.4 & 11.5) */}
      {/* 
        BYLAWS NODES (Unit 11.4 & 11.5) 
        Optimized for 375px screens: Reduced padding from p-10 to p-5 to expand available text width 
        from 295px to 335px, avoiding cramped, illegible lines.
      */}
      <div className="bg-black/60 border border-white/5 p-5 rounded-[12px] flex flex-col gap-6 shadow-inner">
        <h5 className="text-[11px] font-black text-[#FFD600] uppercase tracking-[0.5em] italic border-b border-white/5 pb-4">Federation Economy Law</h5>
        <div className="grid grid-cols-1 gap-10 text-[10px] text-white/65 uppercase leading-relaxed font-bold italic">
          <p>
            "THE MONTHLY LAW: ALLIANCE DRUMS TURN ON A HARD-LOCKED 744H (31-DAY) CYCLE. JACKPOT SETTLEMENT FOLLOWS THE 75/15/10 CLEAVE ARCHITECTURE."
          </p>
          <p>
            "THE PERSISTENT STAKE: TICKET SERIALS ARE BOUND TO THE USER ID. THEY RETAIN VALIDITY ACROSS UNIT SEVERANCE UNTIL THE DRUM TURNS."
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClanHall;
