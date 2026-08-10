import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../../logic/firebase';
import { useBrain } from '../../logic/brainfile';

interface RegistryClan {
  id: string;
  name: string;
  motto: string;
  sigil: string;
  hue1: string;
  hue2: string;
  founder_uid: string;
  founder_name: string;
  members_count: number;
  jackpot_yield: number;
  active_drums: number;
}

interface ClanRegistryProps {
  onSelectClan: (clanId: string) => void;
  onTreatyRequest: (clanId: string) => void;
  viewerIsKing: boolean;
}

/**
 * @docblock
 * CLAN_REGISTRY - THE FEDERATION ARCHIVE
 * Real-time ledger tracking active sovereign configurations.
 * Purged duplicate metrics per Unit 11.4.
 */
export const ClanRegistry: React.FC<ClanRegistryProps> = ({
  onSelectClan,
  onTreatyRequest,
  viewerIsKing,
}) => {
  const { acolyte } = useBrain();
  const [clans, setClans] = useState<RegistryClan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const clansRef = collection(db, 'clans');
    const q = query(clansRef, orderBy('jackpot_yield', 'desc'));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const list: RegistryClan[] = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || 'UNKNOWN CLAN',
          motto: data.motto || '',
          sigil: data.sigil || '⚛',
          hue1: data.hue1 || '#FFD600',
          hue2: data.hue2 || '#D32F2F',
          founder_uid: data.founder_uid || '',
          founder_name: data.founder_name || 'ANONYMOUS',
          members_count: typeof data.members_count === 'number' ? data.members_count : 0,
          jackpot_yield: typeof data.jackpot_yield === 'number' ? data.jackpot_yield : 0,
          active_drums: typeof data.active_drums === 'number' ? data.active_drums : 0,
        };
      });
      setClans(list);
      setLoading(false);
    }, (error) => {
      console.error("[CLAN_REG_LOAD_ERROR]", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const sortedClans = useMemo(() => {
    return [...clans].sort((a, b) => b.jackpot_yield - a.jackpot_yield);
  }, [clans]);

  if (loading) {
    return (
      <div className="py-16 text-center text-white/40 text-[10px] font-mono tracking-widest uppercase animate-pulse flex flex-col items-center justify-center gap-2">
        <span className="text-[10px] text-[#FFD600] uppercase font-black tracking-widest animate-pulse">
          LOADING FEDERATION RECORDS
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 font-mono pb-4">
      {/* SECTION HEADER */}
      <div className="flex flex-col gap-1 p-2 border-l-2 border-[#D32F2F] bg-black/20 rounded-r-[4px]">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-xs font-black text-[#FFD600] uppercase tracking-wider italic">FEDERATION REGISTRY</h3>
          <span className="text-[8px] text-white/20 uppercase font-black tracking-wider italic">
            SECURE LEDGER ONLINE
          </span>
        </div>
        <div className="flex items-center gap-1.5 justify-between mt-0.5 border-t border-white/5 pt-1">
          <span className="text-[8px] text-[#D32F2F] font-black uppercase tracking-wider">FEDERATION STATUS:</span>
          <span className="text-[8px] text-white/40 font-black uppercase animate-pulse">SCAN MODE ACTIVE</span>
        </div>
      </div>

      {/* CLAN LIST */}
      <div className="flex flex-col gap-4">
        {sortedClans.map((clan, idx) => {
          const isMyClan = acolyte?.clan_id === clan.id;
          return (
            <div 
              key={clan.id} 
              className="bg-[#16161E]/80 border border-[#D32F2F]/30 rounded-[8px] p-4 flex flex-col items-center gap-4 shadow-xl transition-all hover:bg-[#1A1A24] group cursor-pointer"
            >
              {/* LEFT DESIGNATOR */}
              <div className="flex items-center gap-4 w-full">
                <div className="w-12 h-12 bg-black rounded-[6px] border border-[#FFD600]/20 flex items-center justify-center text-2xl shadow-inner shrink-0">
                  <span className="drop-shadow-[0_0_20px_rgba(255,214,0,0.3)]">{clan.sigil}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-lg font-black text-[#FFD600] uppercase tracking-tight truncate leading-none">
                      {clan.name}
                    </h4>
                    <span className="text-[9px] font-black text-white/10 italic">#{idx + 1}</span>
                    {isMyClan && (
                      <span className="text-[8px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-[4px] border border-emerald-500/20 font-black tracking-wider uppercase">DOMICILE</span>
                    )}
                  </div>
                  <p className="text-[9px] text-white/40 italic mt-1 uppercase tracking-wider truncate">
                    "{clan.motto || 'NO CLAN MOTTO DEFINED'}"
                  </p>
                </div>
              </div>

              {/* MIDDLE METRICS */}
              <div className="grid grid-cols-2 gap-4 bg-black/40 p-3 rounded-[8px] border border-white/5 font-mono w-full">
                <div className="flex flex-col gap-0.5 text-center">
                  <span className="text-[7px] text-white/20 uppercase font-black tracking-widest">JACKPOT YIELD</span>
                  <span className="text-xs font-black text-[#FFF200]">
                    {(clan.jackpot_yield || 0).toLocaleString()} <span className="text-[8px] text-[#FFF200]/50 font-medium">P</span>
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 text-center">
                  <span className="text-[7px] text-white/20 uppercase font-black tracking-widest">ACTIVE DRUMS</span>
                  <span className="text-xs font-black text-[#FAFAFA]">
                    {clan.active_drums || 0}
                  </span>
                </div>
              </div>

              {/* RIGHT CONTROLS */}
              <div className="w-full">
                {!isMyClan && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onTreatyRequest(clan.id);
                    }}
                    className="w-full bg-[#FF5E00] hover:bg-orange-600 text-white py-2.5 rounded-[6px] font-black uppercase text-[9px] tracking-wider transition-all shadow-md active:scale-95 border-b-2 border-orange-900"
                  >
                    REQUEST TREATY
                  </button>
                )}
                {isMyClan && (
                  <div className="text-center py-1">
                    {/* Copy pass: internal "NODE" identifier replaced with user-facing "Scout" */}
                    <span className="text-[9px] text-white/40 font-black uppercase tracking-widest">Scout</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ClanRegistry;
