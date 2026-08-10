import React, { useState } from 'react';
import { useBrain } from '../../logic/brainfile';

interface ClanApplyProps {
  clanId: string;
  clanName: string;
  onSuccess: () => void;
}

/**
 * CLAN_APPLY - THE TREATY OFFICE
 * Dedicated terminal for Crew Kings to request alliance docking.
 * Enforces the LONE_UNIT law.
 */
export const ClanApply: React.FC<ClanApplyProps> = ({ clanId, clanName, onSuccess }) => {
  const { acolyte, crew, applyToClan } = useBrain();
  const [statement, setStatement] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isKing = acolyte?.role === 'Founder' || acolyte?.isArchitect;
  const isLoneUnit = !acolyte?.clan_id;

  const handleExecute = async () => {
    if (!statement.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    
    try {
      await applyToClan(clanId, clanName, statement.trim());
      setIsSubmitting(false);
      onSuccess();
    } catch (error: any) {
      console.error("[CLAN_APPLY_ERROR]", error);
      setIsSubmitting(false);
      setErrorMsg(error?.message || 'FAILED TO TRANSMIT TREATY');
    }
  };

  if (!isKing) {
    return (
      <div className="p-12 bg-black/40 border border-[#D32F2F] rounded-[12px] text-center font-mono">
        <span className="text-4xl mb-4 block">🚫</span>
        <h4 className="text-xl font-black text-[#D32F2F] uppercase tracking-widest mb-2">DIPLOMATIC_RESTRICTION</h4>
        {/* Copy pass: internal "CONSTITUENT UNIT" identifier replaced with user-facing "member Crew" */}
        <p className="text-white/40 text-[10px] uppercase italic">
          Only the King (Founder) of a member Crew may initiate an Alliance Treaty.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 font-mono animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* TREATY HEADER */}
      <div className="grid grid-cols-1 gap-6 bg-black/40 border border-white/5 p-6 rounded-[12px] shadow-inner"> {/* Mobile-only layout optimization: strict 1-column grid configuration without responsive breakpoints */}
        <div className="flex flex-col gap-1">
          <span className="text-[9px] text-white/30 uppercase font-black tracking-widest">REQUESTING_UNIT</span>
          <span className="text-lg font-black text-[#FFD700] uppercase truncate">{crew?.name || 'UNIDENTIFIED_UNIT'}</span>
        </div>
        <div className="flex flex-col gap-1 text-right">
          <span className="text-[9px] text-white/30 uppercase font-black tracking-widest">TARGET_FEDERATION</span>
          <span className="text-lg font-black text-white uppercase truncate">{clanName}</span>
        </div>
      </div>

      {!isLoneUnit && (
        <div className="bg-[#FF5E00]/10 border border-[#FF5E00] p-6 rounded-[12px] flex items-center gap-4">
          <span className="text-2xl animate-pulse">⚠️</span>
          <p className="text-[10px] text-[#FF5E00] font-black uppercase tracking-widest leading-relaxed">
            [ NOTICE: YOUR UNIT IS ALREADY DOCKED. REQUESTING A NEW TREATY WILL SEVER EXISTING ALLIANCE BUFFS. ]
          </p>
        </div>
      )}

      {/* INPUT: TREATY TERMS */}
      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-end px-1">
          <label className="text-[10px] text-white/40 uppercase font-black tracking-[0.4em]">TREATY_PROPOSAL_STATEMENT</label>
          <span className={`text-[8px] font-black ${statement.length >= 1900 ? 'text-[#D32F2F]' : 'text-white/20'}`}>
            {statement.length} / 2000
          </span>
        </div>
        <textarea
          value={statement}
          onChange={(e) => setStatement(e.target.value.slice(0, 2000))}
          placeholder="DESCRIBE YOUR UNIT'S PRODUCTION CAPACITY. WHY SHOULD YOU BE DOCKED IN THIS FEDERATION?"
          className="bg-black border border-white/10 p-8 rounded-[8px] text-sm text-[#FFD700] outline-none focus:border-[#FFD700] min-h-[250px] resize-none uppercase shadow-2xl leading-relaxed"
        />
      </div>

      {errorMsg && (
        <div className="bg-[#D32F2F]/10 border border-[#D32F2F] p-4 rounded-[8px] text-center font-mono">
          <p className="text-xs font-black text-[#D32F2F] tracking-wide uppercase">⚠️ TREATY REJECTION</p>
          <p className="text-white/60 text-[9px] uppercase font-bold tracking-widest mt-1">{errorMsg}</p>
        </div>
      )}

      {/* ACTION: TREATY HANDSHAKE */}
      <button
        onClick={handleExecute}
        disabled={!statement.trim() || isSubmitting}
        className="bg-[#FF5E00] hover:bg-orange-600 text-white py-8 rounded-[12px] font-black uppercase text-xs tracking-[0.8em] transition-all shadow-[0_0_50px_rgba(255,109,0,0.2)] active:scale-95 disabled:grayscale disabled:opacity-30 border-b-4 border-orange-900"
      >
        {isSubmitting ? 'TRANSMITTING_TREATY...' : '[ EXECUTE TREATY HANDSHAKE ]'}
      </button>

      <div className="text-center">
        <p className="text-[8px] text-white/10 uppercase tracking-widest italic font-mono">
          Sentinels log all diplomatic communications. Protocol violations result in unit-wide referral severance.
        </p>
      </div>
    </div>
  );
};