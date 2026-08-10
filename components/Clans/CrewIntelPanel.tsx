import React, { useState, useEffect } from 'react';
import { SatelliteCrew } from './constants';
import { collection, query, where, limit, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

interface CrewIntelPanelProps {
  selectedCrewId: string;
  clanId: string;
  crewData: SatelliteCrew;
}

interface MemberData {
  uid: string;
  alias: string;
  role: string;
  isKnight?: boolean;
  isBannerman?: boolean;
  clan_role?: string;
  vanguard_rank?: string;
}

const ROLE_WEIGHTS: Record<string, number> = {
  Founder: 100,
  Sergeant: 90,
  Admin: 80,
  Mod: 70,
  Knight: 60,
  Bannerman: 50,
  Acolyte: 10,
};

const getMemberWeight = (member: MemberData): number => {
  if (member.role === 'Founder') return 100;
  if (member.role === 'Sergeant') return 90;
  if (member.role === 'Admin') return 80;
  if (member.role === 'Mod') return 70;
  
  const isKnight = member.vanguard_rank === 'KNIGHT' || member.clan_role === 'Knight' || member.isKnight === true;
  const isBannerman = member.vanguard_rank === 'BANNERMAN' || member.clan_role === 'Bannerman' || member.isBannerman === true;
  if (isKnight) return 60;
  if (isBannerman) return 50;
  
  return 10;
};

const getDisplayRole = (member: MemberData): string => {
  if (member.role === 'Founder') return 'FOUNDER';
  if (member.role === 'Sergeant') return 'SERGEANT';
  if (member.role === 'Admin') return 'ADMIN';
  if (member.role === 'Mod') return 'MOD';
  
  const isKnight = member.vanguard_rank === 'KNIGHT' || member.clan_role === 'Knight' || member.isKnight === true;
  const isBannerman = member.vanguard_rank === 'BANNERMAN' || member.clan_role === 'Bannerman' || member.isBannerman === true;
  if (isKnight) return 'KNIGHT';
  if (isBannerman) return 'BANNERMAN';
  
  return 'ACOLYTE';
};

const getBadgeStyles = (roleStr: string): string => {
  switch (roleStr) {
    case 'FOUNDER': return 'text-[#FFD600] border-[#FFD600]/20 bg-[#FFD600]/10';
    case 'SERGEANT': return 'text-[#D32F2F] border-[#D32F2F]/20 bg-[#D32F2F]/10';
    case 'ADMIN': return 'text-[#FF5E00] border-[#FF5E00]/20 bg-[#FF5E00]/10';
    case 'MOD': return 'text-[#FFF200] border-[#FFF200]/20 bg-[#FFF200]/10';
    case 'KNIGHT': return 'text-white border-white/20 bg-white/10';
    case 'BANNERMAN': return 'text-white/60 border-white/10 bg-white/5';
    default: return 'text-white/40 border-white/5 bg-white/5';
  }
};

/**
 * CrewIntelPanel
 * Displays real-time synced roster list of crews and static details with optimal layouts.
 */
export const CrewIntelPanel: React.FC<CrewIntelPanelProps> = ({
  selectedCrewId,
  clanId,
  crewData,
}) => {
  const [activeTab, setActiveTab] = useState<'ROSTER' | 'VITALS'>('ROSTER');
  const [members, setMembers] = useState<MemberData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Firestore real-time roster listener targeting crew members
  useEffect(() => {
    setLoading(true);
    const usersRef = collection(db, 'users');
    const q = query(
      usersRef,
      where('crew_id', '==', selectedCrewId),
      limit(20)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: MemberData[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            alias: data.alias || 'UNKNOWN_MEMBER',
            role: data.role || 'Acolyte',
            isKnight: data.isKnight || false,
            isBannerman: data.isBannerman || false,
            clan_role: data.clan_role,
            vanguard_rank: data.vanguard_rank,
          };
        });

        // Sort results by computed role weight descending
        list.sort((a, b) => getMemberWeight(b) - getMemberWeight(a));
        setMembers(list);
        setLoading(false);
      },
      (error) => {
        console.error('[CREW_INTEL] error loading roster:', error);
        handleFirestoreError(error, OperationType.GET, 'users');
        setLoading(false);
      }
    );

    return () => unsub();
  }, [selectedCrewId]);

  return (
    <div className="bg-[#16161E] border border-white/10 rounded-[8px] p-3 h-48 flex flex-col min-h-0" id="crew-intel-panel">
      {/* Dynamic Selector Header */}
      <div className="flex border-b border-white/10 mb-3" id="crew-intel-tabs">
        <button
          onClick={() => setActiveTab('ROSTER')}
          className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all font-mono ${activeTab === 'ROSTER' ? 'border-[#FF5E00] text-[#FF5E00]' : 'border-transparent text-white/40'}`}
          id="tab-crew-roster"
        >
          Roster
        </button>
        <button
          onClick={() => setActiveTab('VITALS')}
          className={`flex-1 pb-2 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all font-mono ${activeTab === 'VITALS' ? 'border-[#FFD600] text-[#FFD600]' : 'border-transparent text-white/40'}`}
          id="tab-crew-vitals"
        >
          Vitals
        </button>
      </div>

      {/* Viewport Content Block */}
      {activeTab === 'ROSTER' && (
        <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-2" id="crew-intel-roster-scroll">
          {loading ? (
            <div className="text-[10px] font-mono uppercase text-white/30 tracking-widest animate-pulse p-4 text-center">
              LOADING ROSTER...
            </div>
          ) : members.length === 0 ? (
            <div className="text-[10px] font-mono uppercase text-white/30 tracking-widest p-4 text-center">
              NO MEMBERS FOUND
            </div>
          ) : (
            members.map((m) => {
              const roleStr = getDisplayRole(m);
              const badgeClass = getBadgeStyles(roleStr);
              const isKnight = m.vanguard_rank === 'KNIGHT' || m.clan_role === 'Knight' || m.isKnight === true;
              const isBannerman = m.vanguard_rank === 'BANNERMAN' || m.clan_role === 'Bannerman' || m.isBannerman === true;

              return (
                <div key={m.uid} className="flex items-center justify-between bg-black/40 border border-white/5 rounded-[6px] px-3 py-1.5" id={`roster-row-${m.uid}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-black text-white uppercase tracking-wider truncate max-w-[120px]">{m.alias}</span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {isKnight && <span title="Vanguard: Knight" className="text-xs">⚔️</span>}
                      {isBannerman && <span title="Vanguard: Bannerman" className="text-xs">🚩</span>}
                    </div>
                  </div>
                  <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-[4px] border flex-shrink-0 ${badgeClass}`}>
                    {roleStr}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'VITALS' && (
        <div className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-4 p-2 font-mono" id="crew-intel-vitals-info">
          <div className="flex flex-col border-l border-[#FF5E00] pl-3 min-w-0">
            <span className="text-[8px] text-white/30 uppercase font-black tracking-widest italic mb-0.5">Crew Identity</span>
            <span className="text-xs font-black text-white uppercase tracking-tight truncate">{crewData.name.replace(/_/g, ' ')}</span>
            <span className="text-[8px] text-white/20 mt-0.5 truncate">{crewData.id}</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col border-l border-[#FFD600] pl-3">
              <span className="text-[8px] text-white/30 uppercase font-black tracking-widest italic mb-0.5">Personnel</span>
              {/* Copy pass: internal "NODES" identifier replaced with user-facing "Members" */}
              <span className="text-xs font-black text-[#FFD600]">{crewData.members} Members</span>
            </div>
            <div className="flex flex-col border-l border-[#FAFAFA] pl-3 min-w-0">
              <span className="text-[8px] text-white/30 uppercase font-black tracking-widest italic mb-0.5">Power Rating</span>
              <span className="text-xs font-black text-[#FAFAFA] truncate">{crewData.power.toLocaleString()} GW</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
