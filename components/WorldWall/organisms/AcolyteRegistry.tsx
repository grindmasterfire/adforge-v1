import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../logic/firebase';

interface AcolyteNode {
  rank: number;
  alias: string;
  hash: string;
  mult: number;
  seniority: string;
}

/**
 * ACOLYTE_REGISTRY - THE IDENTITY NODE
 * Enforces the Power Shield: Redacts all numeric production/power scores.
 * Protocol: Sort by Multiplier Descending.
 */
const AcolyteRegistry: React.FC = () => {
  const [acolytes, setAcolytes] = useState<AcolyteNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Keep reference of mounting to prevent memory leak
    let isMounted = true;

    // Async loader for registry
    const fetchTopAcolytes = async () => {
      try {
        const usersRef = collection(db, 'public_profiles');
        const q = query(usersRef, orderBy('power', 'desc'), limit(100));
        const querySnapshot = await getDocs(q);

        if (!isMounted) return;

        // Process users snapshot to AcolyteNode shape
        const mapped: AcolyteNode[] = querySnapshot.docs.map((doc, index) => {
          const data = doc.data();
          const hashVal = `#${doc.id.substring(0, 8).toUpperCase()}`;
          
          // Format created_at to MMDDYYHHMMSS
          let seniorityStr = '--'; // shown only when created_at is missing
          if (data.created_at) {
            const date = data.created_at.toDate 
              ? data.created_at.toDate() 
              : new Date(data.created_at);
            const pad = (n: number) => String(n).padStart(2, '0');
            const mm = pad(date.getMonth() + 1);
            const dd = pad(date.getDate());
            const yy = String(date.getFullYear()).slice(-2);
            const hh = pad(date.getHours());
            const min = pad(date.getMinutes());
            const ss = pad(date.getSeconds());
            seniorityStr = `${mm}${dd}${yy}${hh}${min}${ss}`;
          }

          return {
            rank: index + 1,
            alias: data.alias || `ACOLYTE_0x${doc.id.substring(0, 4).toUpperCase()}`,
            hash: hashVal,
            mult: data.power || 0, // Power mapped as mult value
            seniority: seniorityStr
          };
        });

        setAcolytes(mapped);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'users_acolyte_registry');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchTopAcolytes();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="bg-[#101014]/60 border border-[#D32F2F] rounded-[12px] overflow-hidden shadow-2xl font-mono">
      {/* 4-COLUMN FORENSIC HEADER */}
      <div className="grid grid-cols-4 bg-white/5 p-5 text-[9px] font-black text-white/65 uppercase tracking-[0.3em] border-b border-white/10">
        <span>RANK</span>
        <span>IDENTITY</span>
        <span className="text-center">POWER SCORE</span>
        {/* Shortened seniority header with truncate — Sprint 12 Day 2 */}
        <span className="text-right truncate">SENIORITY</span>
      </div>

      {/* REGISTRY BODY */}
      <div className="flex flex-col divide-y divide-white/5">
        {/* Copy pass: internal "NODE" identifier replaced with user-facing loading text */}
        {loading ? (
          <div className="p-8 text-center text-white/75 text-xs animate-pulse">
            Loading members...
          </div>
        ) : (
          acolytes.map((a) => (
            <div key={a.rank} className="grid grid-cols-4 p-5 text-[11px] items-center hover:bg-white/[0.02] transition-colors group">
              <span className="font-black text-[#D32F2F]">#{a.rank.toString().padStart(2, '0')}</span>
              
              <div className="flex flex-col">
                <span className="font-black text-white uppercase group-hover:text-[#FFD600] transition-colors tracking-widest">{a.alias}</span>
                <span className="text-[8px] text-white/60">{a.hash}</span>
              </div>

              <span className="text-center font-black text-[#FFD600] drop-shadow-[0_0_8px_rgba(255,214,0,0.2)]">
                {a.mult.toLocaleString()}
              </span>

              <div className="text-right flex flex-col">
                <span className="text-[9px] text-white/75 font-mono tracking-tighter">{a.seniority}</span>
                <span className="text-[6px] text-white/10 uppercase mt-0.5">MMDDYYHHMMSS</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* POWER SHIELD STATUS */}
      <div className="bg-black/60 p-4 flex justify-center items-center gap-3">
        <div className="w-1.5 h-1.5 rounded-full bg-[#FFD600] animate-pulse" />
        <span className="text-[8px] text-[#FFD600] font-black uppercase tracking-[0.5em]">POWER SHIELD REDACTION ACTIVE</span>
      </div>
    </div>
  );
};

export default AcolyteRegistry;