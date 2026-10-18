import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../logic/firebase';
import { getCrewDelta } from '../../../logic/physics';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

// Same rolling window the server banks with (summitMultiplier.ts rollingCrewPower)
const rollingPower = (data: any): number => {
  const log: { power: number; ts: number }[] = Array.isArray(data.power_log) ? data.power_log : [];
  if (log.length === 0) return Math.max(0, data.total_power || 0);
  const since = Date.now() - THIRTY_DAYS_MS;
  return Math.max(0, log.filter(e => e.ts >= since).reduce((a, e) => a + (Number(e.power) || 0), 0));
};

interface UnitNode {
  rank: number;
  name: string;
  power?: number;
  mult?: number;
  pops?: string;
  yield?: number;
  drums?: number;
  crews?: string;
}

/**
 * UNIT_STANDINGS - CREW & CLAN HUBS
 * High-fidelity registries for Unit-level performance.
 */
const UnitStandings: React.FC<{ mode: 'CREWS' | 'CLANS' }> = ({ mode }) => {
  const isCrews = mode === 'CREWS';
  const [units, setUnits] = useState<UnitNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const fetchData = async () => {
      try {
        if (isCrews) {
          const crewsRef = collection(db, 'crews');
          const q = query(
            crewsRef, 
            where('status', '==', 'ACTIVE'),
            orderBy('total_power', 'desc'),
            limit(50)
          );
          const querySnapshot = await getDocs(q);

          if (!isMounted) return;

          const mapped: UnitNode[] = querySnapshot.docs.map((doc, idx) => {
            const data = doc.data();
            return {
              rank: idx + 1,
              name: data.name || 'UNKNOWN_CREW',
              power: data.total_power || 0,
              // Crew delta each docked member gets (Dc), not a stored field nobody wrote
              mult: getCrewDelta(rollingPower(data), true),
              pops: `${data.members_count || 0}/50`
            };
          });

          setUnits(mapped);
        } else {
          const clansRef = collection(db, 'clans');
          const q = query(
            clansRef,
            where('status', '==', 'ACTIVE'),
            limit(50)
          );
          const querySnapshot = await getDocs(q);

          if (!isMounted) return;

          const mapped: UnitNode[] = querySnapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              rank: 1, // placeholders assigned first
              name: data.name || 'UNKNOWN_FEDERATION',
              yield: data.jackpot_yield || 0,
              drums: data.active_drums || 0,
              crews: `${Array.isArray(data.member_crews) ? data.member_crews.length : 0}/9`
            };
          });

          // Client-side sort by yield desc
          const sorted = mapped.sort((a, b) => (b.yield || 0) - (a.yield || 0));
          const ranked = sorted.map((u, idx) => ({
            ...u,
            rank: idx + 1
          }));

          setUnits(ranked);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, isCrews ? 'crews_standings' : 'clans_standings');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [isCrews]);

  return (
    <div className="bg-[#101014]/60 border border-[#D32F2F] rounded-[12px] overflow-hidden shadow-2xl font-mono">
      {/* DYNAMIC HEADER */}
      <div className="grid grid-cols-5 bg-white/5 p-5 text-[9px] font-black text-white/65 uppercase tracking-[0.3em] border-b border-white/10">
        <span>RANK</span>
        <span>{isCrews ? 'CREW' : 'CLAN'} NAME</span>
        <span className="text-center">{isCrews ? 'POWER' : 'JACKPOT YIELD'}</span>
        <span className="text-center">{isCrews ? 'CREW Δ' : 'ACTIVE DRUMS'}</span>
        <span className="text-right">{isCrews ? 'POPS' : 'CREWS'}</span>
      </div>

      <div className="flex flex-col divide-y divide-white/5">
        {loading ? (
          <div className="p-8 text-center text-white/75 text-xs animate-pulse">
            LOADING STANDINGS LEDGER...
          </div>
        ) : (
          units.map((u) => (
            <div key={u.rank} className="grid grid-cols-5 p-5 text-[11px] items-center hover:bg-white/[0.02] transition-colors group">
              <span className="font-black text-[#D32F2F]">#{u.rank.toString().padStart(2, '0')}</span>
              <span className="font-black text-white uppercase tracking-widest">{u.name}</span>
              
              {isCrews ? (
                <span className="text-center font-bold text-white/60">{u.power?.toLocaleString()} P</span>
              ) : (
                <span className="text-center font-black text-[#FFF200] drop-shadow-[0_0_8px_rgba(255,242,0,0.3)]">{u.yield?.toLocaleString()} C</span>
              )}

              <span className="text-center font-black text-[#FFD600]">{isCrews ? `+${(u.mult || 0).toFixed(4)}` : u.drums}</span>
              <span className="text-right text-white/75">{isCrews ? u.pops : u.crews}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default UnitStandings;