import React, { useState } from 'react';
import { callFunction } from '../../logic/firebase';
import { ClanSovereigntyState } from './useClanSovereignty';

interface ClanDeedPanelProps {
  clanId: string;
  viewerUid: string;
  sov: ClanSovereigntyState;
}

/**
 * ClanDeedPanel — Triple Handshake (Charter Panel 8)
 * Offer → accept → seal, only between Kings docked in this clan. The panel
 * shows the live server state; clanDeedAction enforces every step.
 */
export const ClanDeedPanel: React.FC<ClanDeedPanelProps> = ({ clanId, viewerUid, sov }) => {
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isHolder = sov.founderUid === viewerUid;
  const offer = sov.deedOffer;
  const nameOf = (uid: string) => sov.kings.find(k => k.uid === uid)?.crewName || 'a docked King';

  const act = async (action: 'OFFER' | 'ACCEPT' | 'SEAL' | 'CANCEL') => {
    setBusy(true);
    setError(null);
    try {
      await callFunction('clanDeedAction', { clanId, action, targetUid: action === 'OFFER' ? target : undefined });
    } catch (e: any) {
      setError(e?.message || 'Deed action failed.');
    } finally {
      setBusy(false);
    }
  };

  const btn = 'w-full py-3 rounded-[6px] font-black uppercase text-[9px] tracking-widest disabled:opacity-40';
  return (
    <div className="bg-[#101014]/80 border border-white/10 p-5 rounded-[12px] flex flex-col gap-4 w-full font-mono">
      <h5 className="text-[9px] font-black text-[#FF5E00] uppercase tracking-[0.3em] border-b border-white/5 pb-3">Alliance Deed</h5>
      <span className="text-[10px] text-white uppercase tracking-widest">Held by: {isHolder ? 'you' : `King of ${nameOf(sov.founderUid)}`}</span>

      {isHolder && !offer && (
        <div className="flex flex-col gap-2">
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="bg-black border border-white/10 p-3 rounded-[6px] text-[10px] font-black uppercase text-white outline-none">
            <option value="">Choose a docked King</option>
            {sov.kings.filter(k => k.uid !== viewerUid).map(k => <option key={k.uid} value={k.uid}>{k.crewName}</option>)}
          </select>
          <button disabled={!target || busy} onClick={() => act('OFFER')} className={`${btn} bg-[#FF5E00] text-white`}>Offer the deed</button>
        </div>
      )}

      {offer && (
        <div className="flex flex-col gap-2">
          <span className="text-[10px] text-[#FFD600] uppercase tracking-widest">
            {offer.status === 'OFFERED' ? `Offered to the King of ${nameOf(offer.to)} — waiting for acceptance` : `Accepted by the King of ${nameOf(offer.to)} — ready to seal`}
          </span>
          {offer.to === viewerUid && offer.status === 'OFFERED' && (
            <button disabled={busy} onClick={() => act('ACCEPT')} className={`${btn} bg-[#FFD600] text-black`}>Accept alliance deed</button>
          )}
          {isHolder && offer.status === 'ACCEPTED' && (
            <button disabled={busy} onClick={() => act('SEAL')} className={`${btn} bg-white text-black`}>Seal the deed (irreversible)</button>
          )}
          {(isHolder || offer.to === viewerUid) && (
            <button disabled={busy} onClick={() => act('CANCEL')} className={`${btn} border border-[#D32F2F] text-[#D32F2F]`}>Cancel</button>
          )}
        </div>
      )}
      {error && <span className="text-[10px] text-[#D32F2F] font-black uppercase tracking-widest">{error}</span>}
    </div>
  );
};
