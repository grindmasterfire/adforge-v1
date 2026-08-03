import React, { useEffect, useState } from 'react';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../logic/firebase';

interface ArchiveNode {
  drumId: string;
  drumHash: string;
  ticketHash: string;
  jackpot: number;
  closedAt: number;
}

/**
 * RAFFLE_ARCHIVE - THE SCIENTIFIC STUDY
 * Focus: Total winner anonymity via forensic dual-hash proof.
 */
const RaffleArchive: React.FC = () => {
  const [archive, setArchive] = useState<ArchiveNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    
    const fetchClosed = async () => {
      try {
        const rafflesRef = collection(db, 'raffles');
        // Simple query without complex orderBy to avoid needing a composite index
        const q = query(
          rafflesRef,
          where('status', '==', 'CLOSED'),
          limit(40)
        );
        const querySnapshot = await getDocs(q);
        
        if (!isMounted) return;

        const mapped: ArchiveNode[] = querySnapshot.docs.map(doc => {
          const data = doc.data();
          const drumId = doc.id;
          const closedAt = data.closed_at || 0;
          return {
            drumId,
            drumHash: data.drum_hash || drumId.slice(-6).toUpperCase() || 'PROTOCOL',
            ticketHash: data.winning_ticket_hash || 'T-REDACTED',
            jackpot: typeof data.prize_coins === 'number' ? data.prize_coins : (typeof data.pool === 'number' ? Math.floor(data.pool * 0.75) : 0),
            closedAt
          };
        });

        // Client-side sort to avoid index errors
        const sorted = mapped.sort((a, b) => b.closedAt - a.closedAt);
        setArchive(sorted);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'raffle_archive_fetch');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchClosed();

    return () => {
      isMounted = false;
    };
  }, []);

  const copyProof = (text: string) => navigator.clipboard.writeText(text);

  return (
    <div className="bg-[#101014]/60 border border-[#D32F2F] rounded-[12px] overflow-hidden shadow-2xl font-mono">
      <div className="grid grid-cols-3 bg-white/5 p-5 text-[9px] font-black text-white/30 uppercase tracking-[0.3em] border-b border-white/10">
        {/* Shortened column labels with truncate — Sprint 12 Day 2 */}
        <span className="truncate">DRUM</span>
        <span className="text-center truncate">FINGERPRINT</span>
        <span className="text-right truncate">JACKPOT</span>
      </div>

      <div className="flex flex-col divide-y divide-white/5">
        {loading ? (
          <div className="p-8 text-center text-white/40 text-xs animate-pulse">
            RETRIEVING FORENSIC LEDGERS...
          </div>
        ) : archive.length === 0 ? (
          <div className="p-12 text-center text-white/20 text-xs uppercase tracking-widest">
            NO CLOSED DRUMS RECORDED
          </div>
        ) : (
          archive.map((node) => (
            <div key={node.drumId} className="grid grid-cols-3 p-5 text-[10px] items-center hover:bg-white/[0.02] transition-colors group">
              <span className="font-black text-white/60 tracking-tighter truncate max-w-full block">{node.drumId}</span>
              
              <div className="flex flex-col items-center gap-1">
                <div 
                  onClick={() => copyProof(`${node.drumHash}:${node.ticketHash}`)}
                  className="bg-black border border-[#D32F2F]/30 px-3 py-1.5 rounded-[4px] cursor-pointer hover:border-[#FFD600] transition-all flex items-center gap-3 shadow-inner"
                >
                  <span className="text-[#FFF200] font-bold tracking-widest">{node.drumHash} : {node.ticketHash}</span>
                  <span className="text-[7px] text-white/10 uppercase font-black">COPY</span>
                </div>
              </div>

              <span className="text-right font-black text-[#1DE9B6] text-sm">
                {node.jackpot.toLocaleString()} C
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RaffleArchive;