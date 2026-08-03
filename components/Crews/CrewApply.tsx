import React, { useState } from 'react';
import { AcolyteData } from '../../types';

interface CrewApplyProps {
  acolyte: AcolyteData | null;
  onApply: (statement: string) => Promise<void>;
  isApplying: boolean;
}

/**
 * CREW_APPLY - THE ENLISTMENT DESK
 * Dedicated application terminal for unit browsing.
 */
const CrewApply: React.FC<CrewApplyProps> = ({ acolyte, onApply, isApplying }) => {
  const [statement, setStatement] = useState('');

  const handleExecute = () => {
    if (!statement.trim() || isApplying) return;
    onApply(statement);
  };

  const hasCurrentCrew = !!acolyte?.crew_id;

  return (
    <div className="flex flex-col gap-5 font-mono animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* THE RESUME NODE: APPLICANT METRICS */}
      <div className="flex flex-col gap-2.5 bg-black/40 border border-white/10 p-3.5 rounded-[8px] shadow-inner">
        <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
          <span className="text-[8px] text-white/30 uppercase font-black tracking-widest">APPLICANT ALIAS</span>
          <span className="text-xs font-black text-[#FFD700] uppercase truncate max-w-[150px]">{acolyte?.alias || 'ANON PROSPECT'}</span>
        </div>
        <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
          <span className="text-[8px] text-white/30 uppercase font-black tracking-widest">PRODUCTION POWER</span>
          <span className="text-xs font-black text-white">{acolyte?.power?.toLocaleString() || '0'}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[8px] text-white/30 uppercase font-black tracking-widest">LOYALTY STATUS</span>
          <span className={`text-[9px] font-black uppercase ${hasCurrentCrew ? 'text-[#FF5E00]' : 'text-green-500'}`}>
            {hasCurrentCrew ? 'DOCKED TO UNIT' : 'UNALIGNED ACRE'}
          </span>
        </div>
      </div>

      {/* THE LOYALTY GATE: SAFETY WARNING */}
      {hasCurrentCrew && (
        <div className="bg-[#FF5E00]/10 border border-[#FF5E00] p-3.5 rounded-[8px] flex items-center gap-3 shadow-[0_0_20px_rgba(255,94,0,0.1)]">
          <span className="text-xl animate-pulse">⚠️</span>
          <p className="text-[8px] text-white font-black uppercase tracking-wider leading-relaxed">
            NOTICE: FINAL BINDING REQUIRES ABANDONING CURRENT POST. ALL UNIT-LEVEL ACCRUALS WILL BE SEVERED.
          </p>
        </div>
      )}

      {/* THE INPUT: CLINICAL STATEMENT */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center px-1">
          <label className="text-[8px] text-white/40 uppercase font-black tracking-widest">UNIT APPLICATION STATEMENT</label>
          <span className={`text-[8px] font-black ${statement.length >= 1900 ? 'text-[#D32F2F]' : 'text-white/20'}`}>
            {statement.length} / 2000
          </span>
        </div>
        <textarea
          value={statement}
          onChange={(e) => setStatement(e.target.value.slice(0, 2000))}
          placeholder="STATE YOUR VALUE TO THE UNIT. LIST EXTRACTION EXPERIENCE. DEFEND YOUR CANDIDACY..."
          className="bg-black border border-white/10 p-3.5 rounded-[6px] text-xs text-[#FFD700] outline-none focus:border-[#FFD700] min-h-[140px] resize-none uppercase shadow-inner leading-relaxed"
        />
      </div>

      {/* THE ACTION: INFERNO BUTTON */}
      <button
        onClick={handleExecute}
        disabled={!statement.trim() || isApplying}
        className="bg-[#FF6D00] hover:bg-orange-600 text-white py-3.5 rounded-[6px] font-black uppercase text-[10px] tracking-wider transition-all shadow-[0_0_30px_rgba(255,109,0,0.2)] active:scale-95 disabled:grayscale disabled:opacity-30"
      >
        {isApplying ? 'TRANSMITTING...' : 'EXECUTE APPLICATION'}
      </button>

      <div className="text-center">
        <p className="text-[8px] text-white/10 uppercase tracking-widest italic font-mono leading-relaxed">
          Sentinels are monitoring this signal. Low-quality applications result in a permanent bar from this unit's registry.
        </p>
      </div>
    </div>
  );
}; export default CrewApply;