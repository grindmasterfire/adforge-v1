import React from 'react';

interface AliasConfirmModalProps {
  newAlias: string;
  onConfirm: () => void;
  onCancel: () => void;
}

// In-app replacement for window.confirm() — native browser dialogs render
// outside the app chrome on mobile and cancelling one was crashing back to splash.
export const AliasConfirmModal: React.FC<AliasConfirmModalProps> = ({ newAlias, onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 z-[6000] bg-black/95 flex items-center justify-center p-6 font-mono">
      <div className="bg-[#101014] border-2 border-[#FFD600] w-full max-w-xl p-10 rounded-[12px] flex flex-col gap-10 shadow-[0_0_40px_rgba(255,214,0,0.3)]">
        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-xl font-black uppercase tracking-[0.4em] text-[#FFD600]">CONFIRM IDENTITY CHANGE</h2>
          <div className="h-px w-full bg-white/10" />
        </div>

        <div className="flex-1 flex items-center justify-center min-h-[100px] px-4">
          <p className="text-[13px] text-white leading-relaxed uppercase tracking-[0.2em] font-black text-center">
            This is your permanent AdForge identity. You can only change it once every 30 days. Change alias to "{newAlias}"?
          </p>
        </div>

        <div className="flex flex-col gap-4 pt-4">
          <button
            onClick={onConfirm}
            className="w-full py-6 rounded-[8px] font-black uppercase text-xs tracking-[0.5em] transition-all active:scale-95 border-b-4 border-black/40 bg-[#FFD600] hover:bg-[#FFB300] text-black"
          >
            ✓ CONFIRM
          </button>
          <button
            onClick={onCancel}
            className="w-full py-4 text-white/20 hover:text-white uppercase text-[10px] font-black tracking-widest transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
