import React from 'react';
import { Board } from '../../../constants/worldWallData';
import { GATE_WARNINGS } from '../../../constants/worldWallFlavor';

interface GateWarningModalProps {
  board: Board;
  onAccept: (severity: string) => void;
  onExit: () => void;
}

const SEVERITY_STYLES: Record<string, any> = {
  GREEN: { border: 'border-[#1DE9B6]', text: 'text-[#1DE9B6]', btn: 'bg-[#1DE9B6] hover:bg-[#00BFA5]', shadow: 'shadow-[0_0_40px_rgba(29,233,182,0.3)]', pulse: '' },
  YELLOW: { border: 'border-[#FFD600]', text: 'text-[#FFD600]', btn: 'bg-[#FFD600] hover:bg-[#FFB300]', shadow: 'shadow-[0_0_40px_rgba(255,214,0,0.3)]', pulse: '' },
  RED: { border: 'border-[#D32F2F]', text: 'text-[#D32F2F]', btn: 'bg-[#D32F2F] hover:bg-red-700', shadow: 'shadow-[0_0_40px_rgba(211,47,47,0.3)]', pulse: '' },
  BLACK: { border: 'border-[#D32F2F]', text: 'text-[#D32F2F]', btn: 'bg-black border border-[#D32F2F] hover:bg-[#D32F2F] hover:text-white', shadow: 'shadow-[0_0_80px_rgba(211,47,47,0.5)]', pulse: 'animate-pulse' }
};

export const GateWarningModal: React.FC<GateWarningModalProps> = ({ board, onAccept, onExit }) => {
  const severity = board.gate || 'GREEN';
  const style = SEVERITY_STYLES[severity];
  const isBlack = severity === 'BLACK';

  return (
    <div className="fixed inset-0 z-[6000] bg-black/95 flex items-center justify-center p-6 font-mono">
      <div className={`${isBlack ? 'bg-black' : 'bg-[#101014]'} border-2 ${style.border} w-full max-w-xl p-10 rounded-[12px] flex flex-col gap-10 ${style.shadow} animate-in zoom-in-95 duration-300 relative overflow-hidden`}>
        
        {/* SCANLINE OVERLAY */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.02] to-transparent bg-[length:100%_4px] pointer-events-none" />

        <div className="flex flex-col items-center gap-4 text-center z-10">
          <div className={`w-3 h-3 rounded-full ${style.btn} ${style.pulse}`} />
          <h2 className={`text-xl font-black uppercase tracking-[0.4em] ${style.text}`}>SEVERITY: {severity}</h2>
          <div className="h-px w-full bg-white/10" />
        </div>

        {/* VERBATIM WARNING SIGN ZONE - Increased visibility and removed italic */}
        <div className="flex-1 flex items-center justify-center min-h-[140px] px-4 z-10">
          <p className="text-[13px] text-white leading-relaxed uppercase tracking-[0.2em] font-black text-center drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
            {GATE_WARNINGS[board.id] || "SIGNAL ACQUIRED: PROCEED WITH CLINICAL CAUTION."}
          </p>
        </div>

        <div className="flex flex-col gap-4 pt-4 z-10">
          <button 
            onClick={() => onAccept(severity)} 
            className={`w-full py-6 rounded-[8px] font-black uppercase text-xs tracking-[0.5em] transition-all active:scale-95 border-b-4 border-black/40 ${style.btn} ${severity === 'BLACK' ? 'text-[#D32F2F]' : 'text-black'}`}
          >
            ✓ ACKNOWLEDGE RISK
          </button>
          <button 
            onClick={onExit} 
            className="w-full py-4 text-white/20 hover:text-white uppercase text-[10px] font-black tracking-widest transition-colors"
          >
            {/* Copy pass: internal "NODE" identifier replaced with user-facing "Leave" */}
            Leave
          </button>
        </div>
      </div>
    </div>
  );
};