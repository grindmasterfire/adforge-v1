import React, { useState } from 'react';
import { ScoredMember } from './VanguardCarousel';

interface SovereigntyAbdicationProps {
  members: ScoredMember[];
  handshakeStatus: 'NULL' | 'OFFERED' | 'ACCEPTED';
  onInitiate: (recipientUid: string) => void;
  onSeal: () => void;
  onCancel: () => void;
  postSignal: (content: string, isPrivate: boolean, isEnclave: boolean) => Promise<void>;
}

/**
 * SOVEREIGNTY_ABDICATION
 * Step-based ownership transfer interface.
 * Verified: Snitch logic fires on Step 1 initiation.
 */
const SovereigntyAbdication: React.FC<SovereigntyAbdicationProps> = ({ 
  members, handshakeStatus, onInitiate, onSeal, onCancel, postSignal 
}) => {
  const [targetUid, setTargetUid] = useState('');

  const handleInitiate = async () => {
    if (!targetUid) return;
    const target = members.find(m => m.uid === targetUid);
    if (!target) return;

    // SNITCH LOGIC: Post to Enclave Board on offer
    await postSignal(`!! SYSTEM ALERT: KING HAS INITIATED ABDICATION TO MEMBER_${target.alias} !!`, false, true);
    onInitiate(targetUid);
  };

  return (
    <div className="bg-[#101014]/80 backdrop-blur-md border border-white/10 p-4 rounded-[8px] flex flex-col gap-4 font-mono shadow-xl">
      <h4 className="text-[10px] font-black text-white/75 uppercase tracking-widest border-b border-white/5 pb-2.5">ATOMIC_HANDSHAKE_PROTOCOL</h4>

      <div className="flex flex-col gap-4 relative"> {/* Mobile-only layout optimization: strict vertically-stacked step layout */}
        <div className={`flex flex-col gap-2.5 ${handshakeStatus !== 'NULL' ? 'opacity-30' : ''}`}>
          <span className="text-[8px] text-[#FF5E00] font-black uppercase tracking-wider">STEP 1: THE OFFER</span>
          <select 
            value={targetUid}
            onChange={(e) => setTargetUid(e.target.value)}
            disabled={handshakeStatus !== 'NULL'}
            className="bg-black border border-white/10 p-2.5 rounded-[6px] text-xs font-black uppercase text-white outline-none focus:border-[#FF5E00]"
          >
            <option value="">SELECT_RECIPIENT</option>
            {/* Canon (Bug #51): the deed goes to a Council member — the crew's officers
                (Sergeant/Admin/Mod) or anyone flagged is_council (initiateDeedTransfer.ts) */}
            {members.filter(m => m.is_council === true || ['Sergeant', 'Admin', 'Mod'].includes(m.role)).map(m => (
              <option key={m.uid} value={m.uid}>{m.alias} (W:{m.weight})</option>
            ))}
          </select>
          <button 
            onClick={handleInitiate}
            disabled={handshakeStatus !== 'NULL'}
            className="bg-[#FF5E00] hover:bg-orange-600 text-white py-2.5 rounded-[4px] font-black uppercase text-[9px] tracking-wider transition-all shadow disabled:grayscale"
          >
            INITIATE HANDSHAKE
          </button>
        </div>

        <div className="flex flex-col gap-2 py-3 border-y border-white/5">
          <span className="text-[8px] text-white/65 font-black uppercase tracking-wider">STEP 2: STATUS</span>
          <div className="flex justify-between items-center w-full">
            <div className={`text-sm font-black uppercase tracking-wider ${handshakeStatus === 'NULL' ? 'text-white/10' : 'text-[#FFD700] animate-pulse'}`}>
              {handshakeStatus}
            </div>
            {handshakeStatus !== 'NULL' && (
              <button onClick={onCancel} className="text-[9px] text-[#D32F2F] font-black uppercase hover:text-white transition-colors">CANCEL OFFER</button>
            )}
          </div>
        </div>

        <div className={`flex flex-col gap-2.5 ${handshakeStatus !== 'ACCEPTED' ? 'opacity-10' : ''}`}>
          <span className="text-[8px] text-white font-black uppercase tracking-wider">STEP 3: THE SEAL</span>
          <p className="text-[8px] text-white/65 uppercase italic">AWAITING_RECIPIENT_HANDSHAKE</p>
          <button 
            onClick={onSeal}
            disabled={handshakeStatus !== 'ACCEPTED'}
            className="bg-[#FAFAFA] text-black py-2.5 rounded-[4px] font-black uppercase text-[9px] tracking-wider transition-all shadow-[0_0_15px_rgba(255,255,255,0.15)] animate-pulse disabled:grayscale"
          >
            EXECUTE ATOMIC SEAL
          </button>
        </div>
      </div>
    </div>
  );
};

export default SovereigntyAbdication;