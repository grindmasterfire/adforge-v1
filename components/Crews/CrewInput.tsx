import React, { useState, useMemo } from 'react';
import { AcolyteData } from '../../types';

interface CrewInputProps {
  acolyte: AcolyteData | null;
  onSend: (content: string, isEnclave: boolean) => Promise<void>;
}

/**
 * CREW_INPUT - FINAL AUDIT (06/06)
 * The Command Line for unit communication.
 * Enforces the Summons Lock: Summoned users are physically forced into Enclave-only mode.
 */
const CrewInput: React.FC<CrewInputProps> = ({ acolyte, onSend }) => {
  const [content, setContent] = useState('');
  const [isEnclave, setIsEnclave] = useState(false);
  const [loading, setLoading] = useState(false);

  // SUMMONS_LOCK_LOGIC: Check if current viewer is under active interrogation
  const isSummoned = useMemo(() => {
    if (!acolyte?.summons_expiry) return false;
    return acolyte.summons_expiry > Date.now();
  }, [acolyte?.summons_expiry]);

  // PHYSICALLY FORCED: isSummoned overrides manual toggle
  const forcedEnclave = isSummoned || isEnclave;

  const handleTransmit = async () => {
    if (!content.trim() || loading) return;
    setLoading(true);
    try {
      // Force the enclave flag to the logic layer
      await onSend(content, forcedEnclave);
      setContent('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-black/60 backdrop-blur-xl border border-[#FF5E00]/30 p-3 rounded-[8px] flex flex-col gap-2.5 shadow-lg font-mono">
      <div className="flex justify-between items-center px-1">
        <label className={`text-[9px] font-black uppercase tracking-widest ${isSummoned ? 'text-[#D32F2F] animate-pulse' : 'text-white/40'}`}>
          {isSummoned ? 'STATUS: INTERROGATION ACTIVE' : 'TRANSMIT SIGNAL'}
        </label>
        <div className="flex items-center gap-3">
          <span className={`text-[8px] font-black uppercase tracking-widest ${forcedEnclave ? 'text-[#D32F2F]' : 'text-white/30'}`}>
            ENCLAVE ONLY
          </span>
          {/* TOGGLE: PHYSICALLY DISABLED IF SUMMONED */}
          <button
            onClick={() => !isSummoned && setIsEnclave(!isEnclave)}
            disabled={isSummoned}
            className={`w-8 h-4 rounded-full relative transition-all border ${
              forcedEnclave ? 'bg-[#D32F2F] border-[#D32F2F]' : 'bg-black/40 border-white/10'
            } ${isSummoned ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <div className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-all ${
              forcedEnclave ? 'left-[16px]' : 'left-0.5'
            }`} />
          </button>
        </div>
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value.slice(0, 2000))}
        placeholder={isSummoned ? "COMMAND LOCKED. RESPOND TO THE ENCLAVE." : "INPUT COMMAND SIGNAL..."}
        className="bg-black/80 border border-white/10 p-2.5 rounded-[6px] text-xs text-[#FFD700] outline-none focus:border-[#FFD700] min-h-[60px] resize-none uppercase shadow-inner"
      />

      <div className="flex justify-between items-center">
        <span className={`text-[8px] font-black ${content.length >= 1900 ? 'text-[#D32F2F]' : 'text-white/20'}`}>
          {content.length} / 2000
        </span>
        <button
          onClick={handleTransmit}
          disabled={!content.trim() || loading}
          className="bg-[#FF5E00] hover:bg-orange-600 text-white px-5 py-2 rounded-[6px] font-black uppercase text-[9px] tracking-wider transition-all active:scale-95 disabled:grayscale"
        >
          {loading ? 'TRANSMITTING...' : 'SEND SIGNAL'}
        </button>
      </div>
    </div>
  );
};

export default CrewInput;