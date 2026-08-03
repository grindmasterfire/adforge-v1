import React from 'react';

interface InputChannelProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  violation: string | null;
  accentColor?: string;
  disabled?: boolean;
  onQuote?: (prefix: string) => void;
}

export const InputChannel: React.FC<InputChannelProps> = ({ 
  value, 
  onChange, 
  onSend, 
  violation,
  accentColor = '#D32F2F',
  disabled = false,
  onQuote
}) => (
  <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#101014]/95 border-t border-white/5 z-[4000] flex flex-col items-center backdrop-blur-xl">
    {/* mobile-first compose bar fix, Sprint 12 Day 2. */}
    {violation && (
      <div className="bg-[#D32F2F] border-2 border-white/40 px-6 py-3 rounded-[8px] shadow-[0_0_80px_rgba(211,47,47,0.8)] mb-4 animate-bounce">
        <span className="text-white font-black text-[10px] uppercase tracking-widest">[ PROTOCOL_VIOLATION: {violation} ]</span>
      </div>
    )}
    <div className="w-full max-w-4xl flex gap-3 items-end">
      <textarea 
        value={value} 
        onChange={(e) => !disabled && onChange(e.target.value)} 
        placeholder={disabled ? value : "INPUT SIGNAL TRANSMISSION..."} 
        disabled={disabled}
        className={`flex-1 bg-black border-2 p-5 text-[#FFF200] text-sm font-mono outline-none uppercase rounded-[12px] min-h-[48px] max-h-[120px] overflow-y-auto shadow-inner transition-all [&::-webkit-scrollbar]:hidden [scrollbar-width:none] ${disabled ? 'opacity-50 cursor-not-allowed border-[#D32F2F]' : ''}`} 
        style={{ borderColor: disabled ? '#D32F2F' : `${accentColor}44` }}
        onFocus={(e) => !disabled && (e.target.style.borderColor = accentColor)}
        onBlur={(e) => !disabled && (e.target.style.borderColor = `${accentColor}44`)}
      />
      <button 
        onClick={onSend} 
        disabled={disabled}
        className={`text-white font-black w-12 h-12 flex-shrink-0 uppercase text-lg rounded-[12px] shadow-2xl active:scale-95 border-b-4 transition-all flex items-center justify-center group ${disabled ? 'opacity-20 cursor-not-allowed' : ''}`}
        style={{ 
          backgroundColor: '#FF6D00', 
          borderColor: '#8B4500' 
        }}
      >
        <span className="group-hover:scale-110 transition-transform">{disabled ? '✕' : '→'}</span>
      </button>
    </div>
  </div>
);