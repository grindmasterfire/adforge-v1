import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, limitToLast, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { AcolyteData } from '../../types';

interface BreadloopLobbyChatProps {
  acolyte: AcolyteData;
  chatRoomId: string;
  seatCount: number;
}

interface ChatMessage {
  id: string;
  uid: string;
  alias: string;
  text: string;
  created_at: any;
}

/**
 * BreadloopLobbyChat
 * Purpose: Provides a private, Firestore-backed chat room for acolytes inside their sequentially assigned group session lobbies.
 * Params:
 *   - acolyte: The logged-in user profile metadata
 *   - chatRoomId: Canonical room ID allocated to the user
 *   - seatCount: Dynamic user presence tracker inside this 10-minute slot
 * Returns: Renders a fully interactive chat console styled with the AdForge Fire Palette.
 * Canon Reference: Breadloop V2 Chat Room Model — sequential room allocation with 100-user cap.
 */
export const BreadloopLobbyChat: React.FC<BreadloopLobbyChatProps> = ({
  acolyte,
  chatRoomId,
  seatCount,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMessagesCountRef = useRef(0);

  // 1. Establish real-time listener for current chat room messages
  useEffect(() => {
    if (!chatRoomId) return;

    const path = `breadloop_chat/${chatRoomId}/messages`;
    const messagesRef = collection(db, path);
    const q = query(messagesRef, orderBy('created_at', 'asc'), limitToLast(100));

    // Bind onSnapshot query
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched: ChatMessage[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          fetched.push({
            id: doc.id,
            uid: data.uid || '',
            alias: data.alias || 'Acolyte',
            text: data.text || '',
            created_at: data.created_at,
          });
        });
        setMessages(fetched);
        setChatError(null);
      },
      (error) => {
        // Enforce FirestoreError reporting spec
        setChatError('Failed to synchronize chat timeline.');
        handleFirestoreError(error, OperationType.GET, path);
      }
    );

    return () => unsubscribe();
  }, [chatRoomId]);

  // 2. Smoothly scroll down whenever a new message reaches the local client state
  useEffect(() => {
    if (messages.length > lastMessagesCountRef.current) {
      scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    lastMessagesCountRef.current = messages.length;
  }, [messages]);

  // 3. Process dispatching a message to the Firestore collection
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    if (trimmed.length > 280) {
      setChatError('Messages are mathematically capped at 280 characters.');
      return;
    }

    setIsSending(true);
    setChatError(null);

    const path = `breadloop_chat/${chatRoomId}/messages`;
    try {
      await addDoc(collection(db, path), {
        uid: acolyte.uid,
        alias: acolyte.alias || 'Acolyte',
        text: trimmed,
        created_at: serverTimestamp(),
      });
      setText('');
    } catch (err: any) {
      setChatError('Message dispatch failed.');
      // Enforce zero leak error standard
      handleFirestoreError(err, OperationType.WRITE, path);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="w-full bg-[#21222C] border border-white/5 rounded-lg p-4 font-mono text-left shadow-2xl mt-6 animate-in slide-in-from-bottom duration-300">
      {/* Header Panel */}
      <div className="flex flex-row justify-between items-center border-b border-white/5 pb-3 mb-3 gap-2"> {/* Mobile-only layout optimization: forced flex-row items-center header layout without sm breakpoints */}
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 bg-[#FFD600] rounded-full animate-ping" />
          <h3 className="text-[#FAFAFA] font-bold text-sm tracking-widest uppercase">
            LOBBY CHAT — ROOM {chatRoomId.split('-ROOM-')[1] || '1'}
          </h3>
        </div>
        <div className="text-[10px] text-white/75 tracking-wider">
          {seatCount} CONFIRMED ACCOLYTES IN ROOM
        </div>
      </div>

      {chatError && (
        <div className="bg-red-950/40 border border-[#D32F2F]/30 rounded text-[#D32F2F] text-[10px] px-3 py-1.5 mb-3">
          {chatError}
        </div>
      )}

      {/* Messages Timeline feed */}
      <div className="max-h-[220px] min-h-[140px] overflow-y-auto space-y-3 pr-1 py-1 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-28 text-white/60 text-[10px] uppercase tracking-widest">
            THE ROOM IS QUIET — BREAK THE SILENCE
          </div>
        ) : (
          messages.map((msg) => {
            const date = msg.created_at?.toDate ? msg.created_at.toDate() : null;
            const timeStr = date
              ? String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0')
              : '--:--';
            
            return (
              <div key={msg.id} className="text-xs leading-relaxed animate-in fade-in duration-200">
                <span className="text-[#FFD600] font-bold mr-1">
                  {/* Bracket label removed — plain text only per standing rule */}
                  {msg.alias}
                </span>
                <span className="bg-white/5 text-[9px] text-[#FFD600]/80 px-1 py-0.5 rounded mr-2 font-black">
                  SEAT
                </span>
                <span className="text-[#FAFAFA] break-words">
                  {msg.text}
                </span>
                <span className="text-[8px] text-white/60 ml-2 font-light">
                  {timeStr}
                </span>
              </div>
            );
          })
        )}
        <div ref={scrollRef} />
      </div>

      {/* Form dispatch bar */}
      <form onSubmit={handleSend} className="flex gap-2 mt-3 pt-3 border-t border-white/5">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="SAY SOMETHING TO THE ROOM..."
          maxLength={280}
          disabled={isSending}
          className="flex-1 bg-[#101014] border border-white/5 focused:border-[#FFD600] rounded px-3 py-2 text-xs text-[#FAFAFA] focus:outline-none placeholder-white/20 transition-all font-mono"
        />
        <button
          type="submit"
          disabled={!text.trim() || isSending}
          className="bg-[#FF6D00] hover:bg-[#FFD600] disabled:bg-white/5 disabled:text-white/60 text-[#FAFAFA] hover:text-[#101014] disabled:hover:text-white/60 font-black text-[10px] uppercase px-4 rounded cursor-pointer disabled:cursor-not-allowed tracking-widest transition-all"
        >
          {isSending ? '...' : 'SEND'}
        </button>
      </form>
    </div>
  );
};
