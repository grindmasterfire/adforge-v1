import React, { useState } from 'react';
import { ClanData, SatelliteCrew } from './constants';
import { ClanApplicationVoter } from './ClanApplicationVoter';

interface ClanSovereigntyProps {
  clan: ClanData;
  viewerWeight: number;
  onTreatyVote: (treatyId: string, accept: boolean) => void;
  satellites: SatelliteCrew[];
  onExecuteSeal: () => void;
  onInitiateDissolution: () => void;
  onRoleUpdate?: (targetUid: string, newRole: string) => void;
  onBootMember?: (targetUid: string) => void;
  onMuteMember?: (targetUid: string) => void;
}

type SovereigntyTab = 'COVENANT' | 'HANDSHAKE' | 'DISSOLUTION';

/**
 * ClanSovereignty Component
 * -------------------------
 * Manages the high-level federation credentials and authority protocols.
 * Styled for mobile at 375px viewport with a clean, 3-tab layout.
 */
export const ClanSovereignty: React.FC<ClanSovereigntyProps> = ({ 
  clan, viewerWeight, satellites, onExecuteSeal, onInitiateDissolution, onRoleUpdate, onBootMember, onMuteMember
}) => {
  const isHighKing = viewerWeight === 100;
  const [activeTab, setActiveTab] = useState<SovereigntyTab>('COVENANT');
  const [handshakeStatus, setHandshakeStatus] = useState<'NULL' | 'OFFERED' | 'ACCEPTED'>('NULL');
  const [targetCrewId, setTargetCrewId] = useState('');
  const [dissolutionVotes] = useState({ yes: 6, total: 7 }); 
  const isUnanimous = dissolutionVotes.yes === dissolutionVotes.total;
  const forgeDate = "2026-02-12 14:22 UTC";
  const councilHash = clan.id.split('-').pop();
  
  const getHandshakeStatusLabel = (s: typeof handshakeStatus) => 
    s === 'NULL' ? 'Awaiting nomination' : s === 'OFFERED' ? 'Offer sent' : 'Accepted';

  const tabs = [
    { id: 'COVENANT', label: 'COVENANT' },
    { id: 'HANDSHAKE', label: 'HANDSHAKE' },
    { id: 'DISSOLUTION', label: 'DISSOLUTION' }
  ] as const;

  return (
    <div className="flex flex-col gap-4 font-mono h-full w-full min-h-0 animate-in fade-in duration-500 relative" id="sovereignty-viewport">
      {/* COMPACT PILL-STYLE TAB NAVIGATION */}
      <div className="flex border border-white/5 bg-black/20 rounded-[8px] overflow-hidden w-full shrink-0" id="sovereignty-tab-nav">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 py-2.5 text-[8px] font-black uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === t.id ? 'bg-[#FFD600] text-black shadow-md font-black' : 'text-white/75 hover:text-white bg-transparent'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ACTIVE SCREEN CONTAINER */}
      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar w-full" id="sovereignty-tab-content">
        {/* TAB 1: COVENANT */}
        {activeTab === 'COVENANT' && (
          <div className="flex flex-col gap-3 w-full animate-in fade-in duration-300">
            <h4 className="text-[10px] font-black text-white/65 uppercase tracking-[0.5em] px-1 italic">Validated Federation Covenant</h4>
            <div className="bg-[#101014]/60 backdrop-blur-xl border-2 border-[#FFD700]/30 p-5 rounded-[12px] relative overflow-hidden shadow-[0_0_80px_rgba(255,215,0,0.1)] w-full">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[180px] opacity-[0.03] pointer-events-none select-none">{clan.sigil}</div>
              <div className="relative z-10 flex flex-col gap-5">
                <div className="flex flex-col gap-3 border-b border-white/5 pb-4">
                  <div className="flex flex-col">
                    <h3 className="text-lg font-black text-[#FFD700] uppercase tracking-tighter">Covenant of Alliance</h3>
                    <span className="text-[8px] text-white/75 uppercase font-black tracking-widest mt-1">Federation Serial: {clan.id}</span>
                  </div>
                  <div className="bg-[#FFD700] text-black px-3 py-1.5 rounded-[4px] font-black text-[9px] uppercase shadow-[0_0_15px_rgba(255,214,0,0.4)] text-center w-full">High Sovereignty: Secure</div>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-white/65 uppercase font-black tracking-widest">Origin Forge</span>
                    <span className="text-[11px] font-black text-white">{forgeDate.split(' ')[0]}</span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[8px] text-white/65 uppercase font-black tracking-widest">Validation Hash</span>
                    <span className="text-[11px] font-black text-[#FFD700]">#{councilHash}</span>
                  </div>
                </div>
                <div className="bg-black/40 p-4 border border-white/5 rounded-[8px] text-center">
                  <p className="text-[9px] text-white/80 leading-relaxed uppercase italic">
                    "This covenant recognizes the collective production of the {clan.name} federation. Satellite units are docked via treaty. Seeding rights are governed by the High Council."
                  </p>
                </div>
                <div className="pt-2 border-t border-white/5">
                  <ClanApplicationVoter clanId={clan.id} />
                </div>
                <div className="flex justify-between items-center text-[7px] text-white/15 uppercase tracking-[0.2em] font-black italic">
                  <span>AdForge Federation Audit V1.3</span>
                  <span>Identity Soldered</span>
                </div>
              </div>
            </div>

            {/* GEMBOT EXPLAINER CARD: Slate Grey (#21222C) surface, Radiant White (#FAFAFA) body text */}
            <div className="bg-[#21222C] border border-white/10 p-4 rounded-[12px] shadow-lg flex flex-col gap-2">
              <h5 className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest">What This Covenant Means</h5>
              <p className="text-[10px] text-[#FAFAFA] leading-relaxed">
                This charter is the only proof a federation exists. It doesn't grant power, multipliers, or special drums — it's a record. The origin forge date and validation hash are permanent; they don't change even if every founding Crew eventually leaves. Sovereignty status reflects whether the federation currently meets the 4-Crew minimum. Drop below that floor and Gembot moves this from SECURE to a countdown toward auto-dissolution — no warning shot, no grace period beyond what's already posted.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: HANDSHAKE */}
        {activeTab === 'HANDSHAKE' && (
          <div className="flex flex-col gap-3 w-full animate-in fade-in duration-300">
            <h4 className="text-[10px] font-black text-white/65 uppercase tracking-[0.5em] px-1 italic">Transfer of High Authority</h4>
            <div className="bg-[#101014]/80 backdrop-blur-md border border-white/10 p-5 rounded-[12px] flex flex-col gap-5 shadow-2xl w-full">
              <h5 className="text-[9px] font-black text-[#FF5E00] uppercase tracking-[0.3em] border-b border-white/5 pb-3">High Handshake Protocol</h5>
              <div className="flex flex-col gap-5 w-full">
                <div className={`flex flex-col gap-2 pb-4 border-b border-white/5 ${handshakeStatus !== 'NULL' ? 'opacity-30' : ''}`}>
                  <span className="text-[8px] text-white/75 font-black uppercase tracking-widest">Step 1: Nominate Successor</span>
                  <select 
                    value={targetCrewId}
                    onChange={(e) => setTargetCrewId(e.target.value)}
                    disabled={handshakeStatus !== 'NULL'}
                    className="bg-black border border-white/10 p-3 rounded-[6px] text-[9px] font-black uppercase text-white outline-none focus:border-[#FFD600] w-full"
                  >
                    <option value="">Select Crew King</option>
                    {satellites.filter(s => s.members > 0).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <button 
                    onClick={() => setHandshakeStatus('OFFERED')}
                    disabled={!targetCrewId || handshakeStatus !== 'NULL'}
                    className="bg-[#FF5E00] hover:bg-orange-600 text-white py-3 rounded-[6px] font-black uppercase text-[9px] tracking-widest transition-all shadow-xl disabled:opacity-10 active:scale-95 cursor-pointer text-center"
                  >
                    Initiate Handshake
                  </button>
                </div>
                <div className="flex flex-col gap-2 pb-4 border-b border-white/5 items-center text-center">
                  <span className="text-[8px] text-white/60 font-black uppercase tracking-widest">Step 2: Treaty Status</span>
                  <div className={`text-sm font-black uppercase tracking-wider ${handshakeStatus === 'NULL' ? 'text-white/10' : 'text-[#FFD700]'}`}>
                    {getHandshakeStatusLabel(handshakeStatus)}
                  </div>
                  {handshakeStatus !== 'NULL' && (
                    <button onClick={() => setHandshakeStatus('NULL')} className="text-[8px] text-[#D32F2F] font-black uppercase hover:text-white transition-colors cursor-pointer">
                      Cancel Nomination
                    </button>
                  )}
                </div>
                <div className={`flex flex-col gap-2 ${handshakeStatus !== 'ACCEPTED' ? 'opacity-15' : ''}`}>
                  <span className="text-[8px] text-white/60 font-black uppercase tracking-widest">Step 3: The High Seal</span>
                  <p className="text-[7px] text-white/70 uppercase italic text-center">Awaiting successor signature</p>
                  <button 
                    onClick={onExecuteSeal}
                    disabled={handshakeStatus !== 'ACCEPTED'}
                    className="bg-[#FAFAFA] text-black py-3 rounded-[6px] font-black uppercase text-[9px] tracking-[0.15em] transition-all shadow-white shadow-2xl active:scale-95 disabled:grayscale cursor-pointer text-center"
                  >
                    Execute Atomic Seal
                  </button>
                </div>
              </div>
            </div>

            {/* GEMBOT EXPLAINER CARD: Slate Grey (#21222C) surface, Radiant White (#FAFAFA) body text */}
            <div className="bg-[#21222C] border border-white/10 p-4 rounded-[12px] shadow-lg flex flex-col gap-2">
              <h5 className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest">What a Seal Means</h5>
              <p className="text-[10px] text-[#FAFAFA] leading-relaxed">
                A Handshake transfers the Deed — full ownership of this Clan — from one docked King to another. It's not a promotion; the outgoing King doesn't retain any structural claim once the seal executes. Every currently docked King must sign before the seal can close, and the window to gather those signatures is 168 hours. If the window lapses without unanimous consent, the nomination clears and someone has to start over. Active drums are untouched either way — tickets already in play ride out to their scheduled draw. What does change the moment the seal closes: every alliance-wide multiplier tied to the old King's tenure zeroes out and recalculates under the new one.
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: DISSOLUTION */}
        {activeTab === 'DISSOLUTION' && (
          <div className="flex flex-col gap-3 w-full animate-in fade-in duration-300">
            <h4 className="text-[10px] font-black text-white/65 uppercase tracking-[0.5em] px-1 italic">Federation Termination</h4>
            <div className="bg-[#101014] border-2 border-[#D32F2F]/30 p-5 rounded-[12px] flex flex-col gap-5 shadow-[inset_0_0_50px_rgba(211,47,47,0.1)] w-full">
              <div className="flex flex-col gap-1 border-b border-white/5 pb-3">
                <h4 className="text-base font-black text-[#D32F2F] uppercase tracking-[0.2em]">Dissolution Console</h4>
                <div className="text-[8px] text-white/65 font-black uppercase tracking-widest bg-[#D32F2F]/10 px-2 py-1 rounded text-center w-full">Protocol: 168H Enforced</div>
              </div>
              <div className="flex flex-col gap-5 w-full">
                <div className="flex flex-col gap-3">
                  <div className="bg-black/60 p-4 rounded-[10px] border border-white/5 flex flex-col items-center gap-2 shadow-inner">
                    <span className="text-[8px] text-white/65 font-black uppercase tracking-widest">Sovereign Consensus</span>
                    <div className="text-2xl font-black text-white tracking-tighter">
                      {dissolutionVotes.yes} <span className="text-white/10 text-xl">/</span> {dissolutionVotes.total}
                    </div>
                    <div className={`text-[7px] font-black uppercase px-3 py-1 rounded-full border text-center ${isUnanimous ? 'bg-green-500/10 border-green-500 text-green-500' : 'bg-[#D32F2F]/10 border-[#D32F2F] text-[#D32F2F]'}`}>
                      {isUnanimous ? 'Consensus Reached' : 'Stability Maintained: Unanimous Consent Required'}
                    </div>
                  </div>
                  {isHighKing && (
                    <button 
                      onClick={onInitiateDissolution}
                      className="bg-[#D32F2F] hover:bg-red-700 text-white py-4 rounded-[10px] font-black uppercase text-[9px] tracking-[0.25em] transition-all shadow-2xl active:scale-95 border-b-4 border-red-900 cursor-pointer text-center"
                    >
                      Cast Sovereign Ballot: Dissolve
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* GEMBOT EXPLAINER CARD: Slate Grey (#21222C) surface, Radiant White (#FAFAFA) body text */}
            <div className="bg-[#21222C] border border-white/10 p-4 rounded-[12px] shadow-lg flex flex-col gap-2">
              <h5 className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest">What Dissolution Means</h5>
              <p className="text-[10px] text-[#FAFAFA] leading-relaxed">
                Dissolving a federation isn't a demotion, it's a full termination — the Clan ceases to exist and every docked Crew returns to independent status. Every currently docked King must cast a ballot; one holdout is enough to preserve the federation, since consensus has to be unanimous, not majority. The window to reach that consensus is 168 hours, same as a Handshake — if it lapses without full agreement, the dissolution vote fails and the Clan stays intact. Tickets already in active drums are protected throughout; they ride out to their scheduled draw regardless of how the vote goes. The one thing that changes immediately once the ballot passes: every alliance-wide multiplier tied to this federation cuts to zero the moment the seal closes.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
