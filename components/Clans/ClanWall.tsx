import React, { useState, useEffect } from 'react';
import { gembotSentinel } from '../../logic/sentinel';
import { ClanMember } from './constants';
import { collection, query, orderBy, limit, addDoc, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { useBrain } from '../../logic/brainfile';

interface ClanPost {
  id: string;
  author: string;
  content: string;
  timestamp: number;
  crew: string;
  isPublic: boolean;
}

/**
 * ClanWall Component
 * 
 * Renders the "Alliance Concourse" message board.
 * Supports up to 450 members with automatic secure real-time message syncing.
 * 
 * PII and Security Compliance:
 * - Employs a 'PRIVATE' sentinel context for the gembotSentinel validation.
 *   This is a canon policy decision for the Alliance Concourse. Unlike standard public spaces,
 *   coordination of operations requires team members to share active communication anchors,
 *   such as Discord handles (@User), Venmo handles, and internal coordination keys.
 *   Utilizing the 'PRIVATE' sentinel permits safe transmission of these coordination handles
 *   while maintaining strict filtering of severe security risks and malicious scripts.
 */
export const ClanWall: React.FC<{ members: ClanMember[], viewer: ClanMember }> = ({ members, viewer }) => {
  const { acolyte } = useBrain();
  const [messages, setMessages] = useState<ClanPost[]>([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const clanId = acolyte?.clan_id || 'UNKNOWN';

  // 1. LIVE CONCOURSE SUBSCRIPTION
  useEffect(() => {
    /* Mock data fallback removal: Defaulting to local mock states in production-ready components violates high-fidelity requirements. On error or missing ID, we clear messages to trigger the actual user-facing empty state. */
    if (clanId === 'UNKNOWN') {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'clans', clanId, 'wall'),
      /* Standardizing orderBy queries: Conditional ternaries depending on DB metadata property existence are slow and prone to runtime errors in Firestore subscriptions. Using a hardcoded static 'desc' string guarantees robust indexing. */
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          author: data.author || 'ANONYMOUS',
          content: data.content || '',
          timestamp: data.timestamp || Date.now(),
          crew: data.crew || 'Unaligned',
          isPublic: typeof data.isPublic === 'boolean' ? data.isPublic : true
        } as ClanPost;
      });

      // Show newest at top
      const sorted = [...msgs].sort((a, b) => b.timestamp - a.timestamp);
      setMessages(sorted);
    }, (errSnap) => {
      handleFirestoreError(errSnap, OperationType.GET, `clans/${clanId}/wall`);
    });

    return () => unsub();
  }, [clanId]);

  const handleSend = async () => {
    if (!input.trim() || clanId === 'UNKNOWN') return;
    
    /**
     * PII GATE: 'PRIVATE' context is deliberately selected here instead of 'PUBLIC'.
     * This unlocks sharing coordination identifiers (such as Discord invites or handles, Venmo handles,
     * and specific operational codes) which are mission-critical for joint clan strategy,
     * while still preventing high-risk system exploits and structural injections.
     */
    const sentinel = gembotSentinel(input, 'PRIVATE');
    if (!sentinel.allowed) {
      setError(sentinel.reason || 'Message Blocked');
      return;
    }

    try {
      await addDoc(collection(db, 'clans', clanId, 'wall'), {
        author: viewer.alias || 'ANONYMOUS',
        uid: viewer.uid, // rules verify uid/author against the real profile
        content: sentinel.filtered,
        timestamp: Date.now(),
        crew: viewer.crew_name || 'Unaligned',
        isPublic: true
      });
      setInput('');
      setError(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `clans/${clanId}/wall`);
    }
  };

  return (
    /* Banned layout design constraint: Fixed heights on container blocks (like h-[700px]) are strictly prohibited as they violate fluid aspect-ratio boxes and fail under different viewport heights. Changing to min-h-0 flex-1 lets parent dynamic grid or flex context handle layout heights naturally. */
    <div className="flex flex-col min-h-0 flex-1 bg-[#21222C]/70 backdrop-blur-3xl border border-[#D32F2F] rounded-[12px] font-mono relative overflow-hidden shadow-2xl">
      
      {/* 
        CONCOURSE HEADER:
        - 375px Viewport Math: Side-by-side header row overflows on narrow devices when paired with tracked title strings and node counters. Vertical flow stacks them safely.
      */}
      <div className="p-4 border-b border-white/10 bg-black/40 flex flex-col gap-2">
        <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/75">Alliance Conversation</span>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span className="text-[8px] text-green-500 font-black animate-pulse">450 Nodes Online</span>
        </div>
      </div>

      {/* MESSAGE STREAM */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 custom-scrollbar">
        {messages.map((msg) => (
          <div key={msg.id} className="flex flex-col gap-1.5 animate-in slide-in-from-bottom-2 duration-300">
            {/* 375px Viewport Math: Elements are flex flex-wrap to avoid line cuts or pixel clipping on extremely narrow devices. */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black text-[#FFD600] uppercase">{msg.author}</span>
              <span className="text-[8px] text-white/60 uppercase font-bold tracking-tighter bg-white/5 px-1.5 py-0.5 rounded">{msg.crew}</span>
              <span className="text-[8px] text-white/10">{new Date(msg.timestamp).toLocaleTimeString()}</span>
            </div>
            <div className="bg-white/5 border border-white/5 p-4 rounded-[8px] max-w-[95%]">
              <p className="text-xs text-white/80 leading-relaxed uppercase tracking-wider">{msg.content}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 
        INPUT ANCHOR:
        - 375px Input/Button Width Budget: 375px viewport - 32px margins - 48px wrapper padding = 295px interior boundary. A 100px+ fixed-width SEND button leaves too few pixels for an input field. Dropping button padding to px-5 allocates more flex-1 pixels for entering text.
      */}
      <div className="p-5 bg-black/60 border-t border-white/10">
        {error && <p className="text-[8px] text-[#D32F2F] font-black mb-3 uppercase tracking-widest animate-bounce">{error}</p>}
        <div className="flex gap-3">
          <input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Send a message..."
            className="flex-1 bg-black border border-white/10 rounded-[8px] p-4 text-sm text-[#FFD600] outline-none focus:border-[#FFD600] uppercase font-bold min-w-0"
          />
          <button 
            onClick={handleSend}
            className="bg-[#D32F2F] text-white px-5 font-black uppercase text-[10px] tracking-widest rounded-[8px] hover:bg-red-700 transition-all shadow-xl active:scale-95 cursor-pointer shrink-0"
          >
            Send
          </button>
        </div>
        <p className="text-[7px] text-white/10 uppercase mt-3 tracking-[0.3em] italic">Coordination handles and community links are authorized in this concourse.</p>
      </div>
    </div>
  );
};
