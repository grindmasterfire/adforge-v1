import React, { useState } from 'react';
import { callFunction } from '../../logic/firebase';
import { useBrain } from '../../logic/brainfile';

/**
 * DeleteAccountPanel
 * Google Play account-deletion control. The server (deleteAccount.ts) does the
 * work; typing DELETE is the confirmation it checks. Coins left in the wallet,
 * escrow and pending winnings are forfeited; payouts already requested are kept.
 */
const DeleteAccountPanel: React.FC = () => {
  const { logout } = useBrain();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    setBusy(true);
    setError('');
    try {
      await callFunction('deleteAccount', { confirm: typed });
      await logout();
    } catch (err: any) {
      setError(err?.message || 'Deletion failed. Try again.');
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full text-[10px] text-white/65 uppercase tracking-widest font-black py-4 border border-white/10 rounded-[12px]">
        Delete my account
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-5 border border-[#D32F2F] rounded-[12px] bg-black/40 font-mono">
      <p className="text-[11px] text-white/80 leading-relaxed">
        This permanently deletes your AdForge profile, history and sign-in. Coins in your wallet, escrow and
        pending winnings are forfeited. Payouts you already requested are still paid. Crew Founders must hand
        off the deed or dissolve the crew first.
      </p>
      <input
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        placeholder="Type DELETE"
        className="bg-black border border-white/20 rounded-[8px] p-3 text-white text-sm"
      />
      {error && <span className="text-[10px] text-[#D32F2F] uppercase">{error}</span>}
      <div className="flex gap-2">
        <button onClick={() => { setOpen(false); setTyped(''); setError(''); }} className="flex-1 py-3 text-[10px] uppercase font-black border border-white/20 rounded-[8px] text-white/80">
          Cancel
        </button>
        <button disabled={typed !== 'DELETE' || busy} onClick={handleDelete} className="flex-1 py-3 text-[10px] uppercase font-black rounded-[8px] bg-[#D32F2F] text-white disabled:opacity-40">
          {busy ? 'Deleting...' : 'Delete forever'}
        </button>
      </div>
    </div>
  );
};

export default DeleteAccountPanel;
