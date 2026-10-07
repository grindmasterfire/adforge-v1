import React, { useState, useEffect } from 'react';
import { doc, collection, query, where, onSnapshot } from '@firebase/firestore';
import { ClanHero } from './ClanHero';
import ClanSignal from './ClanSignal';
import { ClanApply } from './ClanApply';
import { ClanCharter } from './ClanCharter';
import { ClanApplicationVoter } from './ClanApplicationVoter';
import { useBrain } from '../../logic/brainfile';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { ClanVitals, SatelliteCrew } from './constants';

// Define the available sub-tabs within the Embassy view
type EmbassyTab = 'SIGNAL' | 'APPLY' | 'VOTE';

// Complete interface configuration of the embassy visual anchor
interface ClanEmbassyProps {
  selectedClanId: string; // The primary identifier of the clan being inspected
  onClose: () => void; // Event trigger to return to primary roster registry
}

/**
 * ClanEmbassy Component
 * 
 * Functions as the "Scouting Chamber" of the alliance workstation.
 * Allows non-member scouts to view restricted information, public signals, and lodge treaty applications
 * prior to fully committing to the federation grid.
 * 
 * Intelligence Redaction Protocol:
 * - To preserve tactical and mechanical information during reconnaissance phases, core operational
 *   metrics (such as real-time power ratings) are fully redacted (set to 0) from scouting views.
 */
export const ClanEmbassy: React.FC<ClanEmbassyProps> = ({ selectedClanId, onClose }) => {
  const { acolyte } = useBrain();
  // Setup isolated state for embassy tabs (defaulting to PUBLIC SIGNAL)
  const [embassyTab, setEmbassyTab] = useState<EmbassyTab>('SIGNAL');
  // Local state to toggle showing the official rule book / charter modal
  const [showCharter, setShowCharter] = useState(false);

  // Real-time scouted clan state (replaces MOCK_CLAN_DATA/MOCK_SATELLITES)
  const [clanVitals, setClanVitals] = useState<ClanVitals | null>(null);
  const [satellites, setSatellites] = useState<SatelliteCrew[]>([]);
  const [loading, setLoading] = useState(true);

  const isMemberOfThisClan = acolyte?.clan_id === selectedClanId || acolyte?.isArchitect;

  useEffect(() => {
    setLoading(true);

    const clanRef = doc(db, 'clans', selectedClanId);
    const unsubClan = onSnapshot(clanRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setClanVitals({
          id: docSnap.id,
          name: data.name || 'UNKNOWN_CLAN',
          sigil: data.sigil || '🌐',
          power: typeof data.power === 'number' ? data.power : 0,
          activeCrews: typeof data.activeCrews === 'number' ? data.activeCrews : 0,
          vanguardStrength: typeof data.vanguardStrength === 'number' ? data.vanguardStrength : 0,
          status: (data.status as any) || 'ACTIVE'
        });
      } else {
        setClanVitals(null);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `clans/${selectedClanId}`);
      setClanVitals(null);
      setLoading(false);
    });

    // Docked crews live in the top-level crews collection (clan_id field),
    // not a clans/{id}/crews subcollection — that path is rules-only and never written.
    const crewsQuery = query(
      collection(db, 'crews'),
      where('clan_id', '==', selectedClanId),
      where('status', '==', 'ACTIVE')
    );

    const unsubCrews = onSnapshot(crewsQuery, (snapshot) => {
      const loaded: SatelliteCrew[] = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: data.name || 'UNKNOWN_CREW',
          power: typeof data.total_power === 'number' ? data.total_power : (typeof data.power === 'number' ? data.power : 0),
          members: typeof data.members_count === 'number' ? data.members_count : 0
        };
      });
      setSatellites(loaded);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'crews');
      setSatellites([]);
    });

    return () => {
      unsubClan();
      unsubCrews();
    };
  }, [selectedClanId]);

  // Redact actual metrics from non-member scouts to protect alliance intelligence
  const embassyVitals = clanVitals ? { ...clanVitals, power: 0 } : null;

  if (loading || !embassyVitals) {
    return (
      <div className="flex items-center justify-center py-20 w-full font-mono" id="clan-embassy-loading">
        <span className="text-[10px] text-white/20 uppercase font-black tracking-[0.4em] animate-pulse">
          Scouting Clan...
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full font-mono relative space-y-8 animate-in fade-in duration-500" id="clan-embassy-scout">
      {/* SCOUTING CHAMBER NAVIGATION HEADER */}
      <div className="flex items-center justify-between" id="embassy-nav-row">
        <button 
          onClick={onClose}
          className="text-[#FFD600] font-black uppercase text-[10px] tracking-widest hover:underline flex items-center gap-2 font-mono"
          id="btn-embassy-back"
        >
          Back to Registry
        </button>
        <span className="text-[10px] text-white/20 uppercase font-black tracking-[0.4em] animate-pulse" id="embassy-active-indicator">
          Embassy Mode Active
        </span>
      </div>

      {/* CLAN PUBLIC DOSSIER / INFORMATION ANCHOR */}
      <div className="rounded-[12px] overflow-hidden border border-white/5" id="embassy-hero-wrapper">
        <ClanHero vitals={embassyVitals} satellites={satellites} clanId={selectedClanId} />
      </div>

      {/* SUB-TRAY SEGMENT SELECTOR */}
      <div className="flex border-b border-white/5 bg-black/20 rounded-t-[12px] overflow-hidden" id="embassy-tab-row">
        <button 
          onClick={() => setEmbassyTab('SIGNAL')}
          className={`flex-1 py-6 text-[10px] font-black uppercase tracking-[0.4em] transition-all font-mono ${embassyTab === 'SIGNAL' ? 'bg-[#FFD600] text-black shadow-lg' : 'text-white/30 hover:text-white'}`}
          id="btn-embassy-tab-signal"
        >
          Public signal
        </button>
        <button 
          onClick={() => setEmbassyTab('APPLY')}
          className={`flex-1 py-6 text-[10px] font-black uppercase tracking-[0.4em] transition-all font-mono ${embassyTab === 'APPLY' ? 'bg-[#FF5E00] text-white shadow-lg' : 'text-white/30 hover:text-white'}`}
          id="btn-embassy-tab-apply"
        >
          Treaty application
        </button>
        {isMemberOfThisClan && (
          <button 
            onClick={() => setEmbassyTab('VOTE')}
            className={`flex-1 py-6 text-[10px] font-black uppercase tracking-[0.4em] transition-all font-mono ${embassyTab === 'VOTE' ? 'bg-[#FFD600] text-black shadow-lg' : 'text-white/30 hover:text-white'}`}
            id="btn-embassy-tab-vote"
          >
            Treaty voting
          </button>
        )}
      </div>

      {/* RENDER DYNAMIC CORE ACCORDING TO EMBASSY SELECTION */}
      <div className="p-6 pb-32" id="embassy-viewport-wrapper">
        {embassyTab === 'SIGNAL' && (
          <ClanSignal isMember={isMemberOfThisClan} clanId={selectedClanId} />
        )}
        {embassyTab === 'APPLY' && (
          <ClanApply 
            clanId={selectedClanId} 
            clanName={selectedClanId.replace('ADF-C-', '').replace('-', ' ')} 
            onSuccess={onClose} 
          />
        )}
        {embassyTab === 'VOTE' && (
          <ClanApplicationVoter clanId={selectedClanId} />
        )}
      </div>

      {/* COMPLIANCE OVERLAY MODAL */}
      {showCharter && (
        <ClanCharter onClose={() => setShowCharter(false)} />
      )}
    </div>
  );
};
