import React, { useState, useMemo } from 'react';
import { gembotSentinel } from '../../logic/sentinel';

interface ClanInputProps {
  onSend: (content: string, isEnclave: boolean) => void;
  isSummoned?: boolean;
}

/**
 * ClanInput Component
 * 
 * Renders the "Federation Console" for sending real-time messages.
 * Uses a dual-layered sentinel gating architecture to filter PII and malicious content:
 * 1. PUBLIC Context (Default): Strictly filters out URLs, Discord invites, and potential PII.
 * 2. PRIVATE Context (Enclave-only): Permissive for operational handles (Discord user keys, Venmo tags)
 *    which are vital for Joint Clan high-table coordination.
 * 
 * Special Operating Rules:
 * - isSummoned Flag: Physically overrides any manual channel toggles. When active, it isolates the user
 *   to the Enclave secure channel under an "Interrogation Lock" to secure communication channels.
 */
export const ClanInput: React.FC<ClanInputProps> = ({ onSend, isSummoned }) => {
  const [content, setContent] = useState('');
  const [isEnclave, setIsEnclave] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PHYSICALLY FORCED: isSummoned overrides manual toggle for secure channel isolation.
  const forcedEnclave = isSummoned || isEnclave;

  const handleTransmit = () => {
    if (!content.trim()) return;
    
    /**
     * PII Gating Mechanism:
     * - 'PRIVATE' context allows communication coordination handles (such as Discord invites or Venmo handles)
     *   which are necessary for joint strategies in closed/secure rooms.
     * - 'PUBLIC' context enforces absolute sanitation for standard users.
     */
    const sentinel = gembotSentinel(content, forcedEnclave ? 'PRIVATE' : 'PUBLIC');
    
    if (!sentinel.allowed && !forcedEnclave) {
      setError(sentinel.reason || 'Message blocked by security filter');
      return;
    }
    onSend(sentinel.filtered, forcedEnclave);
    setContent('');
    setError(null);
  };

  return (
    <div className="bg-black/40 border-t border-white/10 p-6 flex flex-col gap-4 font-mono">
      {/* 
        375px Viewport Adaptation:
        - Side-by-side header row of wide-tracked label and toggles collides and overflows on narrow screens.
        - Stacking vertically ('flex-col gap-2') lets elements expand naturally to full width.
      */}
      <div className="flex flex-col gap-2 px-1">
        <label className={`text-[10px] font-black uppercase tracking-[0.4em] ${isSummoned ? 'text-[#D32F2F] animate-pulse' : 'text-white/75'}`}>
          {isSummoned ? 'Interrogation Lock Active' : 'Transmit Federation Signal'}
        </label>
        
        <div className="flex items-center justify-between">
          <span className={`text-[9px] font-black uppercase tracking-widest ${forcedEnclave ? 'text-[#FF5E00]' : 'text-white/60'}`}>
            Enclave Only
          </span>
          {/* TOGGLE: PHYSICALLY DISABLED IF SUMMONED */}
          <button
            onClick={() => !isSummoned && setIsEnclave(!isEnclave)}
            disabled={isSummoned}
            className={`w-10 h-5 rounded-full relative transition-all border ${
              forcedEnclave ? 'bg-[#FF5E00] border-[#FF5E00]' : 'bg-black/40 border-white/10'
            } ${isSummoned ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white transition-all ${
              forcedEnclave ? 'left-[22px]' : 'left-1'
            }`} />
          </button>
        </div>
      </div>
      {error && (
        <div className="bg-[#D32F2F] text-white p-3 rounded-[4px] text-[8px] font-black uppercase tracking-widest animate-bounce">
          {error}
        </div>
      )}
      {/* 
        375px Input/Button Width Budget:
        - 375px viewport - 48px wrapper padding = 327px interior boundary.
        - A 'px-10' button (~80px total width) leaves only ~247px for typing.
        - Dropping button padding to 'px-5' (~40px) allocates more flex-1 pixels for entering text.
      */}
      <div className="flex gap-4">
        <textarea 
          value={content}
          onChange={e => setContent(e.target.value.toUpperCase())}
          placeholder={isSummoned ? "Signal locked. Respond to the enclave..." : "Input federation signal..."}
          className="flex-1 bg-black/60 border border-white/10 rounded-[8px] p-4 text-sm text-[#FFD700] outline-none focus:border-[#FFD700] shadow-inner resize-none h-24"
        />
        <button 
          onClick={handleTransmit}
          disabled={!content.trim()}
          className="bg-[#D32F2F] text-white px-5 font-black uppercase text-[10px] tracking-widest rounded-[8px] hover:bg-red-700 transition-all shadow-xl active:scale-95 h-24 border-b-4 border-red-900 disabled:opacity-20 shrink-0"
        >
          Send
        </button>
      </div>
      
      <p className="text-[7px] text-white/10 uppercase tracking-[0.2em] italic">
        "Public signals are filtered for links and PII. Enclave signals are secured for alliance leadership."
      </p>
    </div>
  );
};