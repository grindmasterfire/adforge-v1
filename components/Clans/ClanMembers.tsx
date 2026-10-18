import React, { useState, useMemo, useEffect } from 'react';
import { CommandTable } from './CommandTable';
import { RosterOverlay } from './RosterOverlay';
import { calculateFederationRanks, getModminTally, RawClanMember } from './FederationAlgebra';
import { getRoleWeight } from '../../logic/physics';
import { collection, query, where, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { useBrain } from '../../logic/brainfile';

interface ClanMembersProps {
  viewerUid: string;
  viewerWeight: number;
  onAction: (targetUid: string, action: string, payload?: any) => void;
  clanId?: string;
}

/**
 * CLAN_MEMBERS - THE FINAL COMMAND TABLE SEAL
 * Assembles the 13-Sigil tactical grid and the industrial pull-up deck.
 * Enforces dynamic Baron Algebra via the Federation Logic Node.
 */
export const ClanMembers: React.FC<ClanMembersProps> = ({ 
  viewerUid, 
  viewerWeight, 
  onAction, 
  clanId: propClanId
}) => {
  const { acolyte } = useBrain();
  const [selectedSigil, setSelectedSigil] = useState<{ category: string; id: string } | null>(null);
  const [members, setMembers] = useState<RawClanMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const clanId = propClanId || acolyte?.clan_id || '';

  // 1. DATA HYDRATION: Real-time query of active users affiliate to the same Clan ID
  useEffect(() => {
    if (!clanId) {
      setMembers([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const q = query(
      collection(db, 'public_profiles'),
      where('clan_id', '==', clanId)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const loaded: RawClanMember[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        const role = data.role || 'Acolyte';
        return {
          uid: docSnap.id,
          alias: data.alias || `ACOLYTE_${docSnap.id.slice(0, 5)}`,
          role: role,
          clan_role: data.clan_role || 'Member',
          weight: typeof data.weight === 'number' ? data.weight : getRoleWeight(role),
          power: typeof data.power === 'number' ? data.power : 0,
          // Stake points expire at the UTC day boundary (functions/src/stakePoints.ts)
          stake_today: data.stake_day === Math.floor(Date.now() / 86400000) ? Number(data.stake_points) || 0 : 0,
          crew_id: data.crew_id || '',
          clan_id: data.clan_id || '', // governance buttons send this as clanId
          crew_name: data.crew_name || '',
          is_council: data.is_council === true,
          isKnight: data.isKnight === true,
          isBannerman: data.isBannerman === true
        };
      });

      setMembers(loaded);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'public_profiles');
    });

    return () => {
      unsub();
    };
  }, [clanId]);

  // 2. DYNAMIC MATH: Process roster through the Logic Node
  const processedRoster = useMemo(() => calculateFederationRanks(members), [members]);
  const modminCensus = useMemo(() => getModminTally(members), [members]);

  /**
   * Client-side derivation of dockedCrews:
   * We group the active `members` list by their `crew_id` to compute the membership counts and names.
   * This is derived client-side directly from the user snapshot rather than spawning a separate Firestore
   * query/listener for the crews collection, saving database operations and guaranteeing strict synchronization.
   */
  const derivedDockedCrews = useMemo(() => {
    const crewMap = new Map<string, { id: string; name: string; members: number }>();
    members.forEach((member) => {
      if (member.crew_id) {
        const existing = crewMap.get(member.crew_id);
        if (existing) {
          existing.members += 1;
        } else {
          crewMap.set(member.crew_id, {
            id: member.crew_id,
            name: member.crew_name || 'Unnamed Crew',
            members: 1
          });
        }
      }
    });
    return Array.from(crewMap.values());
  }, [members]);

  const handleSigilOpen = (category: string, id: string) => {
    setSelectedSigil({ category, id });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 font-mono">
        {/* 
          Loading state comment:
          Waiting for the real-time onSnapshot listener on the 'public_profiles' collection 
          (matching the specified clan_id) to return its initial population.
        */}
        <span className="text-xs text-[#FFF200] uppercase font-black tracking-widest animate-pulse">
          Decoding command uplink...
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10 font-mono animate-in fade-in duration-700 relative">
      
      {/* 13-SIGIL COMMAND GRID */}
      <div className="relative">
        <div className="absolute -left-4 top-0 bottom-0 w-1 bg-[#FFF200] shadow-[0_0_15px_#FFF200]" />
        <CommandTable onSigilClick={handleSigilOpen} dockedCrews={derivedDockedCrews} />
      </div>

      {/* 
        BUREAUCRACY STATUS MONITOR:
        Changed to `flex flex-col gap-2` layout to stack vertically for 375px screens.
        Inline documentation: At 375px, the side-by-side layout clips/collides with the right-side text.
        Vertical stacking ensures both left-hand census statistics and right-hand active laws get full viewport width.
      */}
      <div className="bg-[#101014]/60 border border-white/5 p-6 rounded-[12px] flex flex-col gap-2 shadow-inner">
        <div className="flex flex-col gap-1">
          {/* Census Monitor Inline Comment: modminCensus.isCapped indicates if the total number of Moderators and Admins has hit the ceiling allowed under the 2/5ths law constraint. */}
          <span className="text-[10px] text-white/65 uppercase font-black tracking-widest italic">Alliance Officer Census (Excluding NCOs)</span>
          <div className="flex items-center gap-4">
             <span className={`text-2xl font-black ${modminCensus.isCapped ? 'text-[#FFD600]' : 'text-white/60'}`}>
               {modminCensus.count} / {modminCensus.ceiling}
             </span>
             {modminCensus.isCapped && (
               <span className="bg-[#FFD600] text-black px-2 py-0.5 rounded text-[8px] font-black uppercase animate-pulse">
                 Officer Cap Reached
               </span>
             )}
          </div>
        </div>
        <div className="text-left">
           <span className="text-[8px] text-white/10 uppercase tracking-[0.4em] font-black italic">
             2/5ths Law Active
           </span>
        </div>
      </div>

      {/* ROSTER PULL-UP DECK */}
      {selectedSigil && (
        <RosterOverlay 
          sigil={selectedSigil}
          onClose={() => setSelectedSigil(null)}
          members={processedRoster as any} 
          viewerWeight={viewerWeight}
          viewerUid={viewerUid}
          onAction={onAction}
        />
      )}
    </div>
  );
};

export default ClanMembers;
