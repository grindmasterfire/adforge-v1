import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, limit, addDoc, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { useBrain } from '../../logic/brainfile';

interface ClanPost {
  id: string;
  author: string;
  content: string;
  timestamp: number;
  isEnclave: boolean;
  role: string;
  origin?: string;
  eternal_hash?: string;
}

interface ClanSignalProps {
  isMember: boolean;
  isSummoned?: boolean;
  clanId?: string;
}

/**
 * ClanSignal - Embedded Transmitter & Live Feed
 * --------------------------------------------
 * Clean, fluid layout perfectly tailored for mobile at 375px.
 * Eliminates all rigid pixel boundaries and hardcoded brackets.
 */
const ClanSignal: React.FC<ClanSignalProps> = ({ isMember, isSummoned, clanId }) => {
  const { acolyte } = useBrain();
  const [messages, setMessages] = useState<ClanPost[]>([]);
  const [input, setInput] = useState('');
  const [isEnclaveMsg, setIsEnclaveMsg] = useState(false);
  const [sending, setSending] = useState(false);

  const cId = clanId || acolyte?.clan_id || 'UNKNOWN';
  const isFounder = acolyte?.role === 'Founder';
  const hasAccess = isMember || isFounder;

  // Real-time signals subscription
  useEffect(() => {
    if (cId === 'UNKNOWN') {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'clans', cId, 'signal'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const loaded: ClanPost[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          author: data.author || 'ANONYMOUS',
          content: data.content || '',
          timestamp: data.timestamp || Date.now(),
          isEnclave: !!data.isEnclave,
          role: data.role || 'Acolyte',
          origin: data.origin || 'Unaligned',
          eternal_hash: data.eternal_hash || '#UNKNOWN',
        };
      });

      setMessages(loaded);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `clans/${cId}/signal`);
    });

    return () => unsub();
  }, [cId]);

  const visibleMessages = useMemo(() => 
    messages.filter(m => hasAccess || !m.isEnclave),
    [messages, hasAccess]
  );

  const handlePost = async () => {
    if (!input.trim() || cId === 'UNKNOWN' || sending) return;
    setSending(true);
    try {
      await addDoc(collection(db, 'clans', cId, 'signal'), {
        author: acolyte?.alias || 'ANONYMOUS',
        uid: acolyte?.uid, // rules verify uid/author/role against the real profile
        content: input.trim(),
        timestamp: Date.now(),
        isEnclave: isEnclaveMsg && hasAccess,
        role: acolyte?.role || 'Acolyte',
        origin: acolyte?.crew_name || 'Alliance Terminal',
        eternal_hash: acolyte?.uid ? `#${acolyte.uid.slice(-7).toUpperCase()}` : '#UNKNOWN'
      });
      setInput('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `clans/${cId}/signal`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 h-full w-full font-mono relative">
      
      {/* LIVE SIGNAL MESSAGE PORT */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar no-scrollbar pr-1 flex flex-col gap-2 pb-1 bg-black/10 rounded-[8px]">
        {visibleMessages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center opacity-15 py-8">
            <span className="text-3xl mb-1.5">📡</span>
            <span className="text-[10px] uppercase font-black tracking-widest">No signals acquired</span>
          </div>
        ) : (
          visibleMessages.map((msg) => {
            const isFounder = msg.role === 'Founder' || msg.role === 'Co-Founder' || msg.role === 'High King';
            return (
              <div 
                key={msg.id} 
                className={`relative bg-black/45 border rounded-[6px] p-3 flex flex-col gap-2 transition-all hover:bg-white/[0.01] ${
                  msg.isEnclave ? 'border-l-2 border-l-[#D32F2F] border-white/5 bg-[#D32F2F]/5' : 'border-white/5'
                }`}
              >
                <div className="flex justify-between items-center text-[8px]">
                  <div className="flex items-center gap-1.5">
                    <span className={`font-black uppercase tracking-wider ${isFounder ? 'text-[#FFD600]' : 'text-white/70'}`}>
                      {msg.author}
                    </span>
                    <span className="text-white/65 uppercase text-[7px] px-1 bg-white/5 rounded">
                      {msg.role}
                    </span>
                    <span className="text-white/15 text-[7px] font-mono">
                      {msg.eternal_hash}
                    </span>
                  </div>
                  <span className="text-white/60 uppercase italic">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <p className="text-[11px] text-white/80 leading-relaxed uppercase tracking-wide">
                  {msg.content}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* SEND CONTROLS FOR LOGGED IN OPERATORS */}
      {hasAccess && (
        <div className="shrink-0 border-t border-white/5 pt-2 flex flex-col gap-2">
          
          {/* CONTROL TOGGLE ROW */}
          <div className="flex items-center justify-between py-1 border-b border-white/5 max-h-8">
            <span className="text-[9px] uppercase tracking-widest text-white/75">
              Transmit Signal
            </span>
            <button
              type="button"
              onClick={() => setIsEnclaveMsg(!isEnclaveMsg)}
              className="flex items-center gap-2 text-[9px] text-white/80 hover:text-white transition-colors"
            >
              <span>Enclave Only</span>
              <div className={`w-6 h-3.5 rounded-full p-0.5 transition-colors ${isEnclaveMsg ? 'bg-[#D32F2F]' : 'bg-white/10'}`}>
                <div className={`w-2.5 h-2.5 rounded-full bg-white transition-transform ${isEnclaveMsg ? 'translate-x-2.5' : 'translate-x-0'}`} />
              </div>
            </button>
          </div>

          {/* TEXTAREA INPUT CONSOLE */}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, 140))}
            placeholder="Input alliance signal..."
            className="w-full h-16 text-[11px] bg-transparent text-white placeholder-white/20 resize-none outline-none focus:ring-0 py-1 uppercase tracking-wider font-mono border-0 p-0"
          />

          {/* SEND TRIGGERS */}
          <div className="flex items-center justify-between">
            <span className="text-[8px] text-white/60 font-mono">
              {input.length}/140
            </span>
            <button
              onClick={handlePost}
              disabled={!input.trim() || sending}
              className="bg-white text-black font-black text-[9px] uppercase tracking-widest px-4 py-2 rounded-[4px] hover:bg-white/90 disabled:opacity-30 disabled:hover:bg-white transition-all cursor-pointer"
            >
              Send Signal
            </button>
          </div>

        </div>
      )}

      {/* LOCKOUT SCREEN WARNING */}
      {!hasAccess && (
        <div className="shrink-0 bg-[#D32F2F]/10 border border-[#D32F2F]/20 p-2.5 rounded-[6px] text-center">
          <p className="text-[9px] text-[#D32F2F] font-black uppercase tracking-wider italic animate-pulse">
            Guest View Active: Enclave Signals Hidden
          </p>
        </div>
      )}

    </div>
  );
};

export default ClanSignal;
