import React, { useState } from 'react';
import { callFunction } from '../../logic/firebase';
import { ClanSovereigntyState } from './useClanSovereignty';

interface ClanDissolutionPanelProps {
  clanId: string;
  viewerUid: string;
  sov: ClanSovereigntyState;
}

/**
 * ClanDissolutionPanel
 * Charter: dissolution needs every docked King's YES; one NO voids the ballot.
 * Separately, any King may withdraw their own crew at any time (no vote).
 */
export const ClanDissolutionPanel: React.FC<ClanDissolutionPanelProps> = ({ clanId, viewerUid, sov }) => {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const isKing = sov.kings.some(k => k.uid === viewerUid);
  const yes = sov.kings.filter(k => sov.votes[k.uid] === true).length;
  const total = sov.kings.length;

  const run = async (fn: string, data: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setNote(null);
    try {
      const res: any = await callFunction(fn, data);
      if (res?.status === 'STABILITY_MAINTAINED') setNote('Stability maintained: unanimous consent required.');
    } catch (e: any) {
      setNote(e?.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const btn = 'w-full py-3 rounded-[8px] font-black uppercase text-[9px] tracking-widest disabled:opacity-40';
  return (
    <div className="bg-[#101014] border-2 border-[#D32F2F]/30 p-5 rounded-[12px] flex flex-col gap-4 w-full font-mono">
      <h4 className="text-base font-black text-[#D32F2F] uppercase tracking-[0.2em]">Dissolution ballot</h4>
      <div className="bg-black/60 p-4 rounded-[10px] border border-white/5 flex flex-col items-center gap-2">
        <span className="text-[8px] text-white/75 font-black uppercase tracking-widest">Kings voting to dissolve</span>
        <span className="text-2xl font-black text-white">{yes} / {total}</span>
        <span className="text-[8px] font-black uppercase text-[#D32F2F] text-center">Unanimous consent required — one NO keeps the clan</span>
      </div>
      {isKing && (
        <div className="flex flex-col gap-2">
          <button disabled={busy || sov.votes[viewerUid] === true} onClick={() => run('clanVoteDissolution', { clanId, vote: true }, 'Vote to dissolve this clan?')} className={`${btn} bg-[#D32F2F] text-white`}>Vote YES: dissolve</button>
          <button disabled={busy} onClick={() => run('clanVoteDissolution', { clanId, vote: false })} className={`${btn} border border-white/20 text-white`}>Vote NO: keep the clan</button>
          <button disabled={busy} onClick={() => run('clanWithdrawCrew', { clanId }, 'THIS WILL SEVER YOUR DOCKING STATUS. PROCEED?')} className={`${btn} bg-[#D32F2F]/20 border border-[#D32F2F] text-[#D32F2F] mt-2`}>Leave alliance (your crew only)</button>
        </div>
      )}
      {note && <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-widest">{note}</span>}
      <p className="text-[10px] text-[#FAFAFA] leading-relaxed font-sans">
        Leaving needs no vote: your crew returns to Lone Unit status at once. If that takes the clan below 4 crews, a 168-hour clock starts to dock a replacement. Tickets already in clan drums stay yours and ride out to their draw either way. The deed holder must hand the deed to another King before leaving.
      </p>
    </div>
  );
};
