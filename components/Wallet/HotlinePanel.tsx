import React from 'react';

interface ChatMessage {
  id: string;
  sender: 'USER' | 'LITTLE_GEM' | 'OFFICE';
  text: string;
  timestamp: string;
  read?: boolean;
}

interface HotlinePanelProps {
  messages: ChatMessage[];
  loading: boolean;
  hasError: boolean;
  input: string;
  setInput: (val: string) => void;
  onSend: () => void;
  scrollRef: React.RefObject<HTMLDivElement>;
  activeSessionId: string | null;
  onNewSession: () => void;
}

/**
 * HotlinePanel
 * Purpose: Pure presentational chat surface — header, message thread, input
 * node. All session/data logic lives in LittleGemHotline.tsx.
 */
export const HotlinePanel: React.FC<HotlinePanelProps> = ({
  messages,
  loading,
  hasError,
  input,
  setInput,
  onSend,
  scrollRef,
  activeSessionId,
  onNewSession
}) => {
  return (
    <div id="hotline-panel" className="flex flex-col h-[500px] bg-[#21222C]/70 backdrop-blur-md border border-[#D32F2F] rounded-[12px] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-4 duration-500">
      {/* HEADER */}
      <div className="p-5 border-b border-white/5 bg-black/40 flex justify-between items-center">
        <div className="flex items-center gap-3">
          {/* Dot reflects function health only: green = available, red = last call errored. */}
          <div className={`w-2.5 h-2.5 rounded-full ${hasError ? 'bg-red-500 shadow-[0_0_10px_#ef4444]' : 'bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]'}`} />
          <h4 className="text-[11px] font-black text-white uppercase tracking-[0.4em]">Little Gem Direct Hotline</h4>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[8px] text-white/30 font-black uppercase tracking-widest italic flex items-center">
            {loading ? 'Transmitting transmission...' : hasError ? 'Connection error. Please try again.' : 'Little Gem is at the desk.'}
          </span>
          <button
            id="new-session-btn"
            onClick={onNewSession}
            disabled={!activeSessionId}
            className="text-[8px] text-white/40 font-black uppercase tracking-widest border border-white/10 rounded-[6px] px-2 py-1 hover:bg-white/5 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            New Session
          </button>
        </div>
      </div>

      {/* CHAT AREA */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 custom-scrollbar bg-black/10">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] ${msg.sender === 'USER' ? 'self-end items-end' : 'self-start items-start'}`}
          >
            <div className="flex items-center gap-2 mb-1 px-1">
              <span className="text-[8px] text-white/20 font-mono font-bold uppercase col-span-2">
                {msg.sender === 'LITTLE_GEM' ? 'MS. GEMS' : msg.sender}
              </span>
              <span className="text-[8px] text-white/10 font-mono italic">#{msg.id.slice(0, 10).toUpperCase()}</span>
            </div>
            <div
              className={`p-4 rounded-[12px] shadow-lg ${
                msg.sender === 'USER'
                ? 'bg-[#FF5E00] text-white rounded-tr-none border border-white/10'
                : 'bg-[#21222C] text-white/90 rounded-tl-none border border-white/5'
              }`}
            >
              <p className="text-[12px] leading-relaxed font-sans font-medium uppercase tracking-wide">{msg.text}</p>
            </div>
            <span className="text-[7px] text-white/10 font-mono mt-1 px-1 uppercase italic">{msg.timestamp}</span>
          </div>
        ))}
        {loading && (
          <div className="flex flex-col max-w-[85%] self-start items-start animate-pulse">
            <div className="flex items-center gap-2 mb-1 px-1">
              <span className="text-[8px] text-white/40 font-mono font-bold uppercase">Ms. Gems</span>
              <span className="text-[8px] text-white/10 font-mono italic">[Transmitting...]</span>
            </div>
            <div className="p-4 rounded-[12px] shadow-lg bg-[#21222C] text-white/40 rounded-tl-none border border-white/5">
              <p className="text-[12px] leading-relaxed font-sans font-medium uppercase tracking-widest">[ Analyzing database matrices ... ]</p>
            </div>
          </div>
        )}
      </div>

      {/* INPUT NODE */}
      <div className="p-4 bg-black/60 border-t border-white/10 flex flex-col gap-3">
        <div className="flex gap-3 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), onSend())}
            onPaste={(e) => {
              // Paste disabled — prevents prompt injection via clipboard.
              e.preventDefault();
            }}
            placeholder={loading ? "Uplink is busy..." : "Type your message for the Office..."}
            disabled={loading}
            className="flex-1 bg-black border border-[#D32F2F]/40 rounded-[8px] p-4 text-sm text-[#FFF200] outline-none focus:border-[#D32F2F] shadow-inner min-h-[48px] max-h-[120px] overflow-y-auto resize-none uppercase font-mono placeholder:text-white/10 disabled:opacity-50"
          />
          <button
            id="call-hotline-btn"
            onClick={onSend}
            disabled={loading || !input.trim()}
            className="bg-[#D32F2F] text-white font-black uppercase text-[14px] rounded-[8px] hover:bg-red-700 transition-all shadow-xl active:scale-95 w-[48px] h-[48px] flex items-center justify-center border-b-4 border-red-900 disabled:opacity-40"
          >
            {loading ? '…' : '→'}
          </button>
        </div>
        <p className="text-[7px] text-white/10 uppercase tracking-[0.3em] text-center font-mono italic">
          "EVERY CALL IS ASSIGNED A FORENSIC SERIAL FOR QUALITY AUDITING."
        </p>
      </div>
    </div>
  );
};
