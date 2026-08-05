import React, { useState, useRef, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { collection, query, orderBy, limit, onSnapshot, doc, updateDoc, getDoc } from '@firebase/firestore';
import { db, callFunction, handleFirestoreError, OperationType } from '../../logic/firebase';

interface ChatMessage {
  id: string;
  sender: 'USER' | 'LITTLE_GEM' | 'OFFICE';
  text: string;
  timestamp: string;
  read?: boolean;
}

// Mirrors the server-side cap in functions/src/littleGemRateLimit.ts.
const DAILY_CALL_CAP = 10;

/**
 * LITTLE_GEM_HOTLINE - THE LIVE WIRE
 * Direct communication bridge between Acolyte and the Office.
 * Connected to live Firestore and littleGemHotline Cloud Function.
 * Updated: Mobile layout polish - Swapped rigid heights for flexible min-h, made input node and send action layout compact and responsive.
 */
const LittleGemHotline: React.FC = () => {
  const { acolyte } = useBrain();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [atDailyCap, setAtDailyCap] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Dot state driven by real rate-limit data, not hardcoded. Green = available, Gold = daily cap reached.
  const checkRateLimitStatus = async (uid: string) => {
    try {
      const usageSnap = await getDoc(doc(db, `users/${uid}/ai_usage/hotline`));
      if (!usageSnap.exists()) {
        setAtDailyCap(false);
        return;
      }
      const data = usageSnap.data();
      const today = new Date().toISOString().slice(0, 10);
      setAtDailyCap(data.date === today && (data.count || 0) >= DAILY_CALL_CAP);
    } catch (error) {
      console.error('[HOTLINE] Error checking rate limit status:', error);
    }
  };

  // 0. CHECK RATE LIMIT STATUS ON MOUNT
  useEffect(() => {
    if (!acolyte?.uid) return;
    checkRateLimitStatus(acolyte.uid);
  }, [acolyte?.uid]);

  // 1. SUBSCRIBE TO LIVE FIRESTORE UPLINK
  useEffect(() => {
    if (!acolyte?.uid) return;

    const path = `users/${acolyte.uid}/hotline_messages`;
    const q = query(
      collection(db, path),
      orderBy('timestamp', 'asc'),
      limit(50)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const loaded: ChatMessage[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          let formattedTime = '00:00';
          
          if (data.timestamp) {
            if (typeof data.timestamp.toDate === 'function') {
              const date = data.timestamp.toDate();
              formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } else if (data.timestamp instanceof Date) {
              formattedTime = data.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } else if (typeof data.timestamp === 'number') {
              formattedTime = new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            } else if (typeof data.timestamp === 'string') {
              formattedTime = data.timestamp;
            }
          }

          return {
            id: docSnap.id,
            sender: data.sender || 'LITTLE_GEM',
            text: data.text || '',
            timestamp: formattedTime,
            read: typeof data.read === 'boolean' ? data.read : true
          };
        });

        // Fallback welcoming message if database folder contains no communication streams
        if (loaded.length === 0) {
          setMessages([
            {
              id: 'WELCOME-INIT',
              sender: 'LITTLE_GEM',
              text: "Welcome to the hotline. Little Gem is currently at the desk if you have questions about your extractions or your crew placement.",
              timestamp: '14:00',
              read: true
            }
          ]);
        } else {
          setMessages(loaded);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );

    return () => unsub();
  }, [acolyte?.uid]);

  // 2. TRIGGER MARK AS READ ACTION ON MOUNT AND ON INCOMING MESSAGES
  useEffect(() => {
    if (!acolyte?.uid || messages.length === 0) return;

    messages.forEach(async (msg) => {
      // Only update unread LITTLE_GEM messages
      if (msg.sender === 'LITTLE_GEM' && msg.read === false && msg.id !== 'WELCOME-INIT') {
        try {
          const ref = doc(db, `users/${acolyte.uid}/hotline_messages`, msg.id);
          await updateDoc(ref, { read: true });
        } catch (error) {
          console.error('[HOTLINE] Error marking message read:', error);
        }
      }
    });
  }, [acolyte?.uid, messages]);

  // 3. AUTO-SCROLL TO BOTTOM
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // 4. CALL THE CLOUD FUNCTION TRANSCEIVER
  const handleSend = async () => {
    if (!input.trim() || !acolyte?.uid || loading) return;

    const messageContent = input;
    setInput('');
    setLoading(true);

    try {
      await callFunction('littleGemHotline', { message: messageContent });
    } catch (err: any) {
      console.error('[HOTLINE] failed calling littleGemHotline:', err.message);
    } finally {
      setLoading(false);
      // Re-check after send resolves, not just on mount — otherwise the dot goes stale
      // the moment a send trips the daily cap mid-session.
      if (acolyte?.uid) checkRateLimitStatus(acolyte.uid);
    }
  };

  return (
    <div id="hotline-panel" className="flex flex-col h-[500px] bg-[#21222C]/70 backdrop-blur-md border border-[#D32F2F] rounded-[12px] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-4 duration-500">
      {/* HEADER */}
      <div className="p-5 border-b border-white/5 bg-black/40 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${atDailyCap ? 'bg-[#FFD600] shadow-[0_0_10px_#FFD600]' : 'bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]'}`} />
          <h4 className="text-[11px] font-black text-white uppercase tracking-[0.4em]">Little Gem Direct Hotline</h4>
        </div>
        <span className="text-[8px] text-white/30 font-black uppercase tracking-widest italic flex items-center">
          {loading ? 'Transmitting transmission...' : atDailyCap ? 'Daily support limit reached. Resets tomorrow.' : 'Little Gem is at the desk.'}
        </span>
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
      {/* Mobile-first cleanup: changed container padding to p-4 and gap to gap-3 for compact display */}
      <div className="p-4 bg-black/60 border-t border-white/10 flex flex-col gap-3">
        {/* Adjusted row layout using items-end and a smaller gap-3 */}
        <div className="flex gap-3 items-end">
          {/* Swapped rigid h-20 for responsive flex min-h-[48px] limit to allow auto-grow/scroll wrapping */}
          <textarea 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
            placeholder={loading ? "Uplink is busy..." : "Type your message for the Office..."}
            disabled={loading}
            className="flex-1 bg-black border border-[#D32F2F]/40 rounded-[8px] p-4 text-sm text-[#FFF200] outline-none focus:border-[#D32F2F] shadow-inner min-h-[48px] max-h-[120px] overflow-y-auto resize-none uppercase font-mono placeholder:text-white/10 disabled:opacity-50"
          />
          {/* Replaced bulky button with compact, square w-[48px] h-[48px] controls and simple status glyph indicators */}
          <button 
            id="call-hotline-btn"
            onClick={handleSend}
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

export default LittleGemHotline;
