import React, { useState, useEffect } from 'react';
import { ClanMember } from './constants';
import { collection, query, orderBy, limit, addDoc, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { useBrain } from '../../logic/brainfile';
import { gembotSentinel } from '../../logic/sentinel';
import { MessageStream, EnclaveMessage } from './MessageStream';
import { getRankColor } from './utils';

interface EnclaveChatProps {
  viewerUid: string;
  viewerWeight: number;
  members: ClanMember[];
  onAction: (targetUid: string, action: string) => void;
  clanId: string;
}

/**
 * EnclaveChat Component (Tactical Alliance Chat Console)
 * 
 * Fully responsive mobile-optimized tactical chat panel designed for 375px viewports.
 * Uses a split structure with MessageStream and utils.ts to maintain file sizes well under 250 lines.
 * 
 * Sizing layout constraints for 375px:
 * - Collapsible Top Drawer for Node tracking: Solves horizontal split issues. Drawer width is 359px.
 * - Stacking Input and Send Row: Vertically stacks the textarea and send button below it.
 */
const EnclaveChat: React.FC<EnclaveChatProps> = ({ 
  viewerUid, 
  viewerWeight, 
  members, 
  onAction, 
  clanId 
}) => {
  const [input, setInput] = useState(''); // Input text compiled in composition textarea.
  const [selectedNode, setSelectedNode] = useState<string | null>(null); // Active member node selected in drawer.
  const [messages, setMessages] = useState<EnclaveMessage[]>([]); // Tactical communications from Firestore.
  const [loading, setLoading] = useState(true); // Network signal loading state.
  const [error, setError] = useState<string | null>(null); // Connection errors / sentinel warnings.
  const [showDrawer, setShowDrawer] = useState(false); // Roster drawer visibility state.
  const { acolyte } = useBrain(); // Hook accessing local acolyte account identity.

  // FIRESTORE LISTENER SUBSCRIPTION:
  // Dynamically subscribes to the 'enclave_messages' subcollection in real time.
  // Sorts by timestamp descending to feed fresh tactical packets instantly into the view portal,
  // returning an unsubscribe cleanup loop to prevent memory and socket leaks upon dismount.
  useEffect(() => {
    if (!clanId) return;

    const q = query(
      collection(db, 'clans', clanId, 'enclave_messages'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      // 4-state guard check: snapshot has loaded successfully, map to messages state
      const msgs = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          author: data.author || 'ANONYMOUS',
          role: data.role || 'Officer',
          crew_origin: data.crew_origin || 'UNALIGNED',
          content: data.content || '',
          timestamp: data.timestamp || Date.now(),
          hash: data.hash || 'UNKNOWN'
        } as EnclaveMessage;
      });

      setMessages(msgs);
      setLoading(false);
      setError(null);
    }, (errorSnap) => {
      setLoading(false);
      setError('Signal synchronization offline');
      handleFirestoreError(errorSnap, OperationType.GET, `clans/${clanId}/enclave_messages`);
    });

    // Cleanup loop: unsubscribes immediately when the active tab shifts or component destroys.
    return () => unsub();
  }, [clanId]);

  /**
   * Submits a newly composed command signal to the secure channel
   */
  const handleSend = async () => {
    if (!input.trim() || !clanId) return;

    // RUN INPUT THROUGH Gembot Sentinel Rules: sanitizes and filters the transmission
    const sentinel = gembotSentinel(input, 'PRIVATE');
    if (!sentinel.allowed) {
      setError(sentinel.reason || 'Message blocked by security filtering');
      return;
    }

    try {
      await addDoc(collection(db, 'clans', clanId, 'enclave_messages'), {
        author: acolyte?.alias || 'ME',
        uid: acolyte?.uid, // rules verify uid/author/role against the real profile
        role: acolyte?.role || 'Acolyte',
        crew_origin: acolyte?.crew_name || 'UNALIGNED',
        content: sentinel.filtered,
        timestamp: Date.now(),
        hash: acolyte?.uid ? acolyte.uid.slice(-7).toUpperCase() : 'UNKNOWN'
      });
      setInput('');
      setError(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `clans/${clanId}/enclave_messages`);
    }
  };

  return (
    <div className="flex flex-col h-full border border-white/5 rounded-[12px] overflow-hidden bg-black/60 backdrop-blur-3xl font-mono shadow-[inset_0_0_50px_rgba(0,0,0,0.5)]">
      
      {/* HEADER CONTROL BAR WITH COLLAPSIBLE TOGGLE */}
      <div className="p-2.5 border-b border-white/10 bg-black/80 flex justify-end items-center shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
        <button 
          onClick={() => setShowDrawer(!showDrawer)}
          className="bg-white/10 hover:bg-white/20 border border-white/25 text-white hover:text-[#FFD600] px-3 py-1.5 rounded-[4px] text-[8px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-[0_1px_3px_rgba(0,0,0,0.5)] active:scale-95"
        >
          {showDrawer ? 'Hide Roster' : 'Roster'}
        </button>
      </div>

      {/* EXPANDABLE COLLAPSIBLE TOP NODE DRAWER */}
      {showDrawer && (
        <div className="border-b border-white/10 bg-black/50 p-2 max-h-[140px] overflow-y-auto custom-scrollbar flex flex-col gap-1.5 animate-in slide-in-from-top-2 duration-200">
          {members.map(m => {
            const isVisitor = m.clan_role === 'Guest' || m.weight < 70;
            const isSelected = selectedNode === m.uid;
            
            return (
              <div 
                key={m.uid} 
                onClick={() => setSelectedNode(isSelected ? null : m.uid)}
                className={`p-2.5 rounded-[6px] transition-all cursor-pointer flex items-center justify-between group ${isSelected ? 'bg-white/10 shadow-inner' : 'hover:bg-white/5'}`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-1.5 h-1.5 rounded-full ${isVisitor ? 'bg-orange-500' : 'bg-[#FFD600]'} animate-pulse`} />
                  <div className="flex flex-col">
                    <span className={`text-[10px] font-black uppercase tracking-tight ${getRankColor(m.clan_role)}`}>
                      {m.alias}
                    </span>
                    <span className="text-[7px] text-white/65 uppercase font-black tracking-wide">
                      {isVisitor ? 'Summoned' : m.crew_name}
                    </span>
                  </div>
                </div>

                {/* Inline Member Actions */}
                {isSelected && m.uid !== viewerUid && (
                  <div className="flex gap-1.5 animate-in fade-in duration-150">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onAction(m.uid, 'CLAN_MUTE'); }} 
                      className="bg-white/5 hover:bg-white/20 border border-white/10 px-2 py-0.5 rounded text-[7px] font-black text-white/80 hover:text-white uppercase transition-all"
                    >
                      Mute
                    </button>
                    {isVisitor && viewerWeight >= 70 && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); onAction(m.uid, 'BANISH'); }} 
                        className="bg-[#D32F2F]/20 hover:bg-[#D32F2F] border border-[#D32F2F]/30 px-2 py-0.5 rounded text-[7px] font-black text-[#D32F2F] hover:text-white uppercase transition-all shadow-md"
                      >
                        Banish
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MAIN: COMMAND SIGNAL STREAM */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-black/20 min-h-[160px]">
        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-4 h-4 border-2 border-t-transparent border-[#FFD600] rounded-full animate-spin mb-2" />
            <span className="text-[8px] text-white/65 uppercase font-black tracking-widest animate-pulse">
              Syncing Signals...
            </span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-black/10">
            <span className="text-[9px] text-white/65 font-bold uppercase tracking-wider mb-1">
              Channel Secure & Silent
            </span>
            <p className="text-[7px] text-white/60 uppercase tracking-widest leading-normal">
              No tactical signals captured on this node yet.
            </p>
          </div>
        ) : (
          <MessageStream messages={messages} />
        )}

        {/* SECURE INPUT ZONE (Stacked controls for 375px touchscreen layout) */}
        <div className="p-3 bg-black/60 border-t border-white/10 flex flex-col gap-2">
          {error && (
            <div className="bg-[#D32F2F]/15 text-[#D32F2F] border border-[#D32F2F]/30 p-2 rounded-[4px] text-[8px] font-black uppercase tracking-wider mb-1 leading-normal">
              Refusal: {error}
            </div>
          )}
          <textarea 
            value={input}
            onChange={e => setInput(e.target.value.toUpperCase())}
            placeholder="Input tactical message..."
            className="w-full bg-black/50 border border-white/10 rounded-[6px] p-2 text-xs text-[#FFD600] outline-none focus:border-[#FFD600] shadow-inner resize-none h-14 uppercase font-bold"
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim()}
            className="w-full bg-[#D32F2F] disabled:bg-red-950/40 text-white disabled:text-white/60 py-2 font-black uppercase text-[9px] tracking-widest rounded-[6px] hover:bg-red-700 transition-all border-b-2 border-red-900/60 active:scale-[0.98]"
          >
            Send
          </button>
        </div>
      </div>

    </div>
  );
};

export default EnclaveChat;
