import React, { useState, useEffect, useMemo } from 'react';
import { Board } from '../../../constants/worldWallData';
import { useBrain } from '../../../logic/brainfile';
import { gembotSentinel } from '../../../logic/sentinel';
import { GembotCard } from '../molecules/GembotCard';
import { InputChannel } from '../molecules/InputChannel';
import { GateWarningModal } from '../molecules/GateWarningModal';
import ControlDrawer from '../molecules/ControlDrawer';
import { maskFinancials } from '../../../logic/slices/socialSlice';
import { ViewState } from '../../../types';
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../../logic/firebase';

interface Post { 
  id: string; 
  author: string; 
  uid: string; 
  hash: string; 
  mult: string; 
  content: string; 
  timestamp: number; 
  isVisible?: boolean;
}

interface ThreadEngineProps {
  board: Board;
  onBack: () => void;
  uidFilter?: string;
  boardId?: string;
}

/**
 * THREAD_ENGINE - FILTER PROTOCOL ENABLED
 * Role: Orchestrates signal streams with optional UID isolation.
 */
const ThreadEngine: React.FC<ThreadEngineProps> = ({ board, onBack, uidFilter, boardId }) => {
  const { acolyte, setView, matrixAction } = useBrain();
  const [msg, setMsg] = useState(''), [violation, setViolation] = useState<string | null>(null);
  const [quotePrefix, setQuotePrefix] = useState(''); // Quote-Link Reply System, Sprint 12 Day 2.
  const [gateAccepted, setGateAccepted] = useState(false), [selectedTarget, setSelectedTarget] = useState<any | null>(null), [muteTimer, setMuteTimer] = useState<string | null>(null);
  
  const handleQuote = (prefix: string) => {
    // Quote-Link Reply System, Sprint 12 Day 2.
    setMsg(prev => prefix + ' ' + prev);
  };
  // Clean up boardId by removing any forward slashes to keep Firestore path clean
  const cleanBoardId = useMemo(() => {
    const rawId = boardId || board?.id || '';
    return rawId.replace(/\//g, '');
  }, [boardId, board]);

  useEffect(() => {
    if (!acolyte) return;
    if (acolyte.room_boot_expiry && acolyte.room_boot_expiry > Date.now()) return setView(ViewState.MAINNAV);
    const interval = setInterval(() => {
      if (acolyte.room_mute_expiry && acolyte.room_mute_expiry > Date.now()) {
        const diff = acolyte.room_mute_expiry - Date.now();
        setMuteTimer(`${Math.floor(diff / 60000).toString().padStart(2, '0')}:${Math.floor((diff % 60000) / 1000).toString().padStart(2, '0')}`);
      } else setMuteTimer(null);
    }, 1000);
    return () => clearInterval(interval);
  }, [acolyte, setView]);

  // Read message logs real-time from Firestore, ordered by timestamp descending, limited to 50 posts
  const [threads, setThreads] = useState<Post[]>([]);

  useEffect(() => {
    if (!cleanBoardId) return;
    const q = query(
      collection(db, 'world_wall', cleanBoardId, 'posts'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loaded: Post[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        let ts = Date.now();
        if (data.timestamp) {
          if (typeof data.timestamp.toMillis === 'function') {
            ts = data.timestamp.toMillis();
          } else if (typeof data.timestamp === 'number') {
            ts = data.timestamp;
          } else if (data.timestamp.seconds) {
            ts = data.timestamp.seconds * 1000;
          }
        }
        loaded.push({
          id: doc.id,
          author: data.author || 'Acolyte',
          uid: data.uid || 'anon',
          hash: data.hash || 'ANON',
          mult: data.mult || '1.00x',
          content: data.content || '',
          timestamp: ts,
          isVisible: data.isVisible !== false,
        });
      });
      setThreads(loaded);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `world_wall/${cleanBoardId}/posts`);
    });
    return () => unsubscribe();
  }, [cleanBoardId]);

  const [blockedUids, setBlockedUids] = useState<string[]>([]);
  const [mutedUids, setMutedUids] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!acolyte?.uid) {
      setBlockedUids([]);
      setMutedUids({});
      return;
    }
    const blocksUnsub = onSnapshot(collection(db, 'users', acolyte.uid, 'blocks'), (snap) => {
      const list: string[] = [];
      snap.forEach((docSnap) => {
        list.push(docSnap.id);
      });
      setBlockedUids(list);
    }, () => {});

    const mutesUnsub = onSnapshot(collection(db, 'users', acolyte.uid, 'mutes'), (snap) => {
      const map: Record<string, number> = {};
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        map[docSnap.id] = data.expiry || 0;
      });
      setMutedUids(map);
    }, () => {});

    return () => {
      blocksUnsub();
      mutesUnsub();
    };
  }, [acolyte?.uid]);

  const displayThreads = useMemo(() => {
    const now = Date.now();

    const filtered = threads.filter(t => {
      if (t.isVisible === false) return false;
      if (blockedUids.includes(t.uid)) return false;
      if (mutedUids[t.uid] && mutedUids[t.uid] > now) return false;
      return true;
    });

    if (!uidFilter) return filtered;
    return filtered.filter(t => t.uid === uidFilter);
  }, [threads, uidFilter, blockedUids, mutedUids]);


  const handleSend = async () => {
    if (!msg.trim() || muteTimer) return;
    const sentinel = gembotSentinel(msg, 'PUBLIC');
    if (!sentinel.allowed) return (setViolation(sentinel.reason || "VIOLATION"), setTimeout(() => setViolation(null), 3000));
    const masked = !!acolyte?.clan_id ? maskFinancials(acolyte) : null;
    
    const postPayload = {
      author: acolyte?.alias || 'Acolyte',
      uid: acolyte?.uid || 'anon',
      hash: masked?.hash || acolyte?.uid?.slice(0, 8).toUpperCase() || "ANON",
      mult: masked?.multiplier || (acolyte?.multiplier || 1).toFixed(2) + 'x',
      content: sentinel.filtered,
      timestamp: serverTimestamp(),
      boardId: cleanBoardId,
      flagCount: 0,
      isVisible: true
    };

    setMsg(''); // Snappy message clearance for better UX
    
    try {
      await addDoc(collection(db, 'world_wall', cleanBoardId, 'posts'), postPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `world_wall/${cleanBoardId}/posts`);
    }
  };

  const renderContent = (content: string) => {
    // Quote-Link Reply System, Sprint 12 Day 2.
    const parts = content.split(/(@\w+|>>\[[A-Z0-9]{6,}\])/g);
    return parts.map((part, i) => {
      if (part.startsWith('@')) {
        return <span key={i} className="text-[#FFD600] font-black">{part}</span>;
      }
      if (part.startsWith('>>[')) {
        return (
          <span 
            key={i} 
            onClick={() => handleQuote(part)} 
            className="text-[#1DE9B6] font-black cursor-pointer hover:underline mx-0.5 inline-block"
            id={`quote-${part.slice(3, -1)}`}
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const isGates = board.sector === "the gates";

  return (
    <div className="flex flex-col space-y-8 pb-64 animate-in slide-in-from-right-10 duration-500 font-mono relative min-h-[60vh]">
      {isGates && !gateAccepted && <GateWarningModal board={board} onAccept={() => setGateAccepted(true)} onExit={onBack} />}
      
      <div className="flex items-center justify-between border-b border-white/5 pb-6 sticky top-0 bg-[#101014] z-[100] pt-4">
        <button onClick={onBack} className="text-[10px] text-white/40 hover:text-white uppercase font-black tracking-widest transition-all bg-transparent">← BACK</button>
        <h3 className="text-xl font-black uppercase tracking-[0.4em] text-[#FFD700]">{board.id}</h3>
        <div className="w-12" />
      </div>

      <div className="transition-all" style={{ opacity: isGates && !gateAccepted ? 0 : 1 }}>
        <GembotCard boardId={board.id} />
        <div className="flex flex-col gap-4 mt-8">
          {displayThreads.map((p) => (
            <div key={p.id} className="bg-[#1a1b23]/95 border border-white/5 rounded-[12px] p-6 flex flex-col gap-3 shadow-xl hover:bg-white/[0.02] group" id={`post-${p.hash}`}>
              <div className="flex justify-between items-center text-[9px] font-black uppercase">
                <div className="flex gap-4">
                  {/* Quote-Link Reply System, Sprint 12 Day 2 — Self-Interaction Guard: tap own to quote, else alias opens panel. */}
                  <button 
                    onClick={() => {
                      if (p.uid === acolyte?.uid) {
                        handleQuote(`>>[${p.hash}]`);
                      } else {
                        setSelectedTarget({ uid: p.uid, alias: p.author, hash: p.hash, role: 'Acolyte', postId: p.id, boardId: cleanBoardId });
                      }
                    }} 
                    className="text-[#FFD700] tracking-widest group-hover:text-white"
                    id={`post-author-${p.hash}`}
                  >
                    {/* Bracket label removed — plain text only per standing rule */}
                    {p.author}
                  </button>
                  {/* Quote-Link Reply System, Sprint 12 Day 2 — Hash tap always quotes. */}
                  <button 
                    onClick={() => handleQuote(`>>[${p.hash}]`)} 
                    className="text-white/10 hover:text-white"
                    id={`post-hash-btn-${p.hash}`}
                  >
                    #{p.hash}
                  </button>
                </div>
                <span className="text-white/10 italic">{new Date(p.timestamp).toLocaleTimeString()}</span>
              </div>
              <p className="text-[14px] text-white/80 leading-relaxed uppercase tracking-wider">{renderContent(p.content)}</p>
              
              {/* Backlink count indicator — Quote-Link Reply System, Sprint 12 Day 2. */}
              {displayThreads.some(t => t.content.includes(`>>[${p.hash}]`)) && (
                <span 
                  className="text-[10px] text-white/40 font-bold self-start mt-1 bg-white/[0.03] px-2 py-0.5 rounded border border-white/5 flex items-center gap-1 select-none"
                  id={`backlink-${p.hash}`}
                >
                  ↩ {displayThreads.filter(t => t.content.includes(`>>[${p.hash}]`)).length} replies
                </span>
              )}
            </div>
          ))}
          {displayThreads.length === 0 && (
            <div className="py-20 text-center opacity-10 text-xs font-black uppercase tracking-[1em]">NO SIGNALS RECORDED</div>
          )}
        </div>
      </div>

      {/* Bracket label & underscore removed — plain text per standing rule */}
      <InputChannel 
        value={muteTimer ? `MESSAGE SILENCED: ${muteTimer}` : msg} 
        onChange={setMsg} 
        onSend={handleSend} 
        violation={violation} 
        disabled={!!muteTimer} 
        onQuote={handleQuote} 
      />
      {selectedTarget && <ControlDrawer target={selectedTarget} viewer={acolyte} onAction={(targetUid, act) => matrixAction(targetUid, act, { postId: selectedTarget.postId, boardId: selectedTarget.boardId })} onClose={() => setSelectedTarget(null)} />}
    </div>
  );
};

export default ThreadEngine;