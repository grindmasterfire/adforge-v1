import React from 'react';
import { getRankColor } from './utils';

export interface EnclaveMessage {
  id: string;
  author: string;
  role: string;
  crew_origin: string;
  content: string;
  timestamp: number;
  hash: string;
}

interface MessageStreamProps {
  /** The chronological stream of messages (newest first) */
  messages: EnclaveMessage[];
}

/**
 * MessageStream Component
 * 
 * Manages rendering of individual secure signals inside the Enclave stream.
 * 
 * Sizing & Layout at 375px:
 * - Employs a text-break wrap layout on text bubbles to prevent layout pushouts.
 * - Restructures metadata (author, crew, timestamp) into multi-row wrappable lines
 *   ensuring no elements overlap or push past the 359px usable boundary.
 */
export const MessageStream: React.FC<MessageStreamProps> = ({ messages }) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar flex flex-col-reverse">
      {[...messages].reverse().map((msg) => (
        <div key={msg.id} className="flex flex-col gap-1.5 max-w-[95%] animate-in slide-in-from-bottom-2 duration-200">
          
          {/* Metadata Row */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[9px] font-black uppercase tracking-wider ${getRankColor(msg.role)}`}>
              {msg.author}
            </span>
            <span className="text-[7px] text-white/30 font-black tracking-tight bg-white/5 px-1.5 py-0.5 rounded border border-white/5 uppercase">
              {msg.crew_origin}
            </span>
            <span className="text-[7px] text-white/10 font-bold">#{msg.hash}</span>
          </div>

          {/* Message Content Bubble */}
          <div className="bg-[#16161E]/70 border border-white/5 p-3 rounded-[10px] shadow-md hover:bg-white/[0.02] transition-all">
            <p className="text-[11px] text-white/80 leading-relaxed uppercase tracking-wider italic font-medium break-words">
              "{msg.content}"
            </p>
          </div>

          {/* Time Stamp Log */}
          <span className="text-[6px] text-white/15 uppercase font-black px-1 tracking-wider">
            Trans Log: {new Date(msg.timestamp).toLocaleTimeString()}
          </span>
        </div>
      ))}
    </div>
  );
};
