import React, { useState, useEffect } from 'react';
import { ScoredMember } from './VanguardCarousel';
import { ROLE_WEIGHTS } from '../../logic/physics';
import { collection, query, orderBy, limit, addDoc, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { useBrain } from '../../logic/brainfile';
import { gembotSentinel } from '../../logic/sentinel';

interface EnclaveMessage {
  id: string;
  author: string;
  role: string;
  content: string;
  timestamp: number;
  hash: string;
}

interface EnclaveChatProps {
  viewerUid: string;
  viewerWeight: number;
  members: ScoredMember[];
  onAction: (targetUid: string, action: string) => void;
}

const EnclaveChat: React.FC<EnclaveChatProps> = ({ viewerUid, viewerWeight, members, onAction }) => {
  const { acolyte } = useBrain();
  const [input, setInput] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [messages, setMessages] = useState<EnclaveMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showRoster, setShowRoster] = useState(false);

  const crewId = acolyte?.crew_id || 'UNKNOWN';

  // Live Subscription
  useEffect(() => {
    if (crewId === 'UNKNOWN') {
      setMessages([
        { id: '1', author: 'FOUNDER_PRIME', role: 'Founder', content: 'ENCLAVE SIGNAL ESTABLISHED. PREPARE FOR MONTHLY WAR DRUM ROTATION.', timestamp: Date.now() - 3600000, hash: '8F92A0284210' },
        { id: '2', author: 'SERGEANT_STRIKE', role: 'Sergeant', content: 'PERIMETER STABLE. NO INFILTRATION DETECTED IN SECTOR 7.', timestamp: Date.now() - 1800000, hash: 'K92Z11183342' },
        { id: '3', author: 'PROSPECT_05', role: 'Acolyte', content: 'SUMMONED: AWAITING COMMANDS.', timestamp: Date.now() - 600000, hash: 'X0P492210012' },
      ]);
      return;
    }

    const q = query(
      collection(db, 'crews', crewId, 'enclave_messages'),
      orderBy('timestamp', 'order' in db ? 'asc' : 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          author: data.author || 'ANONYMOUS',
          role: data.role || 'Acolyte',
          content: data.content || '',
          timestamp: data.timestamp || Date.now(),
          hash: data.hash || 'UNKNOWN'
        } as EnclaveMessage;
      });

      if (msgs.length > 0) {
        // Show ascending or descending depending on layout order (reversing is done in render)
        const sorted = [...msgs].sort((a, b) => b.timestamp - a.timestamp);
        setMessages(sorted);
      }
    }, (errSnap) => {
      handleFirestoreError(errSnap, OperationType.GET, `crews/${crewId}/enclave_messages`);
    });

    return () => unsub();
  }, [crewId]);

  const handleSend = async () => {
    if (!input.trim() || crewId === 'UNKNOWN') return;

    const sentinel = gembotSentinel(input, 'PRIVATE');
    if (!sentinel.allowed) {
      setError(sentinel.reason || 'Blocked by sentinel');
      return;
    }

    try {
      await addDoc(collection(db, 'crews', crewId, 'enclave_messages'), {
        author: acolyte?.alias || 'ME',
        role: acolyte?.role || 'Acolyte',
        content: sentinel.filtered,
        timestamp: Date.now(),
        hash: acolyte?.uid ? acolyte.uid.slice(-7).toUpperCase() : 'UNKNOWN'
      });
      setInput('');
      setError(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `crews/${crewId}/enclave_messages`);
    }
  };

  const modminList = members.filter(m => m.weight >= ROLE_WEIGHTS.Mod || (m.summons_expiry && m.summons_expiry > Date.now()));

  const getRankColor = (role: string) => {
    if (['Founder', 'Co-Founder'].includes(role)) return 'text-[#FFD700]';
    if (role === 'Admin') return 'text-[#FF5E00]';
    if (role === 'Sergeant') return 'text-[#D32F2F]';
    if (role === 'Mod') return 'text-[#FFFF00]';
    if (role === 'Knight') return 'text-[#FFFF00]';
    if (role === 'Bannerman') return 'text-white';
    return 'text-white/40';
  };

  return (
    <div className="flex flex-col h-full border border-white/5 rounded-[8px] overflow-hidden bg-black/60 backdrop-blur-3xl font-mono shadow-inner">
      {/* HEADER WITH TOGGLEABLE ROSTER */}
      <div className="border-b border-white/10 bg-white/5 flex flex-col shrink-0">
        <div 
          onClick={() => setShowRoster(!showRoster)}
          className="p-2 px-3 flex justify-between items-center cursor-pointer hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
            {/* Copy pass: internal "NODES" identifier replaced with user-facing "Staff" */}
            <span className="text-[9px] font-black uppercase tracking-widest text-white/60">Enclave Staff ({modminList.length})</span>
          </div>
          <span className="text-[8px] font-black uppercase text-[#FFD700] tracking-wider">
            {showRoster ? '▼ CLOSE' : '▲ VIEW ROSTER'}
          </span>
        </div>
        
        {showRoster && (
          <div className="max-h-[80px] overflow-y-auto border-t border-white/5 bg-black/40 p-1.5 space-y-1 custom-scrollbar no-scrollbar">
            {modminList.map(m => {
              const isVisitor = (m.summons_expiry && m.summons_expiry > Date.now() && m.weight < 70);
              return (
                <div 
                  key={m.uid} 
                  onClick={() => setSelectedNode(selectedNode === m.uid ? null : m.uid)}
                  className={`p-1.5 px-2 rounded-[4px] transition-all cursor-pointer flex items-center justify-between ${selectedNode === m.uid ? 'bg-white/10 shadow-inner' : 'hover:bg-white/5'}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FFFF00] animate-pulse" />
                    <div className="flex flex-col">
                      <span className={`text-[10px] font-black uppercase ${getRankColor(m.role)}`}>{m.alias}</span>
                      <span className="text-[7px] text-white/20 uppercase font-bold">
                        {isVisitor ? 'SUMMONED GUEST' : m.role}
                      </span>
                    </div>
                  </div>
                  
                  {selectedNode === m.uid && m.uid !== viewerUid && (
                    <div className="flex gap-2 animate-in fade-in slide-in-from-right-2 duration-200">
                      <button onClick={() => onAction(m.uid, m.isMuted ? 'UNMUTE' : 'MUTE')} className="text-[7px] font-black text-white/40 hover:text-white uppercase transition-colors">{m.isMuted ? 'UNMUTE' : 'MUTE'}</button>
                      {(isVisitor || m.weight < ROLE_WEIGHTS.Mod) && viewerWeight >= ROLE_WEIGHTS.Mod && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onAction(m.uid, 'BANISH'); }} 
                          className="text-[7px] font-black text-[#D32F2F] hover:text-white hover:bg-[#D32F2F] px-1 py-0.5 rounded transition-all uppercase"
                        >
                          BANISH
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CHAT/MESSAGE PANEL */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-black/20">
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 custom-scrollbar no-scrollbar flex flex-col-reverse">
          {[...messages].reverse().map(msg => (
            <div key={msg.id} className="flex flex-col gap-0.5 max-w-[90%] animate-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center gap-1.5">
                <span className={`text-[9px] font-black uppercase ${getRankColor(msg.role)}`}>{msg.author}</span>
                <span className="text-[7px] text-white/20 font-bold">#{msg.hash}</span>
              </div>
              <div className="bg-white/5 border border-white/5 p-2 px-3 rounded-[8px] shadow backdrop-blur-md">
                <p className="text-[10px] text-white/95 leading-normal uppercase tracking-wider">{msg.content}</p>
              </div>
              <span className="text-[6px] text-white/10 uppercase font-black px-1">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
            </div>
          ))}
        </div>

        {/* INPUT NODE */}
        <div className="p-2 bg-black/40 border-t border-white/10 flex flex-col gap-1.5 shrink-0">
          {error && (
            <div className="text-[8px] font-black uppercase text-[#D32F2F] tracking-wider animate-pulse bg-[#D32F2F]/10 border border-[#D32F2F]/30 px-2 py-1 rounded-[4px]">
              GEMBOT SENTINEL: {error}
            </div>
          )}
          <div className="flex gap-2">
            <input 
              value={input}
              onChange={e => setInput(e.target.value.toUpperCase())}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  handleSend();
                }
              }}
              placeholder="TRANSMIT SECURE SIGNAL..."
              className="flex-1 bg-black/60 border border-white/10 rounded-[6px] p-1.5 px-2.5 text-xs text-[#FFFF00] outline-none focus:border-[#FFFF00] shadow-inner font-mono uppercase"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim()}
              className="bg-[#D32F2F] text-white px-3 font-black uppercase text-[9px] tracking-widest rounded-[6px] hover:bg-red-700 transition-all shadow-md active:scale-95 disabled:opacity-20"
            >
              SEND
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnclaveChat;