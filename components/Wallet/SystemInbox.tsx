import React, { useState, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { collection, query, orderBy, limit, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

interface SystemMessage {
  ms: number;
  timestamp: string;
  hash: string;
  text: string;
  isNew: boolean;
}

/**
 * SYSTEM_INBOX - THE LOG NODE
 * Clinical record of non-financial system events.
 * Real-time aligned: Synced with /users/{uid}/notifications query.
 */
const SystemInbox: React.FC = () => {
  const { acolyte } = useBrain();
  const [messages, setMessages] = useState<SystemMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Epoch ms for any timestamp shape the two streams use
  const toMs = (ts: any): number => {
    if (!ts) return 0;
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (ts instanceof Date) return ts.getTime();
    if (typeof ts === 'number') return ts;
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  // Today's events show the time; older ones show the date so days don't blur together
  const formatMs = (ms: number): string => {
    if (!ms) return '--';
    const d = new Date(ms);
    return d.toDateString() === new Date().toDateString()
      ? d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const mapToSystemMessage = (docSnap: any): SystemMessage => {
    const data = docSnap.data();
    const ms = toMs(data.timestamp ?? data.created_at);
    return {
      ms,
      timestamp: formatMs(ms),
      hash: data.hash || docSnap.id.slice(0, 8).toUpperCase(),
      text: data.text || data.message || '',
      isNew: typeof data.isNew === 'boolean' ? data.isNew : (typeof data.is_new === 'boolean' ? data.is_new : false),
    };
  };

  // Firestore collection event subscriber — merges user notifications and platform broadcasts
  useEffect(() => {
    if (!acolyte?.uid) {
      setMessages([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    let userNotifications: SystemMessage[] = [];
    let broadcasts: SystemMessage[] = [];

    const mergeAndSort = () => {
      const merged = [...userNotifications, ...broadcasts];
      // Newest first by real time (sorting the HH:MM:SS text mixed days up)
      merged.sort((a, b) => b.ms - a.ms);
      setMessages(merged);
      setLoading(false);
    };

    // Listener 1: User-specific notifications
    const notifPath = `users/${acolyte.uid}/notifications`;
    const notifQuery = query(collection(db, notifPath), orderBy('timestamp', 'desc'), limit(20));

    const unsub1 = onSnapshot(
      notifQuery,
      (snapshot) => {
        userNotifications = snapshot.docs.map(mapToSystemMessage);
        mergeAndSort();
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, notifPath);
        setLoading(false);
      }
    );

    // Listener 2: Platform-wide broadcasts
    const broadcastQuery = query(collection(db, 'broadcasts'), orderBy('timestamp', 'desc'), limit(20));

    const unsub2 = onSnapshot(
      broadcastQuery,
      (snapshot) => {
        broadcasts = snapshot.docs.map(mapToSystemMessage);
        mergeAndSort();
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'broadcasts');
        setLoading(false);
      }
    );

    return () => {
      unsub1();
      unsub2();
    };
  }, [acolyte?.uid]);

  // Render modular loading chassis if fetching
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-8 border border-dashed border-white/10 rounded-[12px] bg-black/40">
        <span className="text-xs text-[#FFF200] font-mono tracking-widest animate-pulse uppercase">
          [ SYNCHRONIZING_SYSTEM_UPLINK... ]
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-500">
      <div className="flex flex-col border border-[#D32F2F] bg-[#21222C]/40 rounded-[12px] overflow-hidden shadow-2xl">
        <div className="grid grid-cols-[52px_80px_1fr] bg-black/40 p-4 text-[9px] font-black text-white/65 uppercase tracking-widest border-b border-white/10 font-mono">
          <span>TIME</span>
          <span>SERIAL</span>
          <span>MESSAGE</span>
        </div>
        <div className="flex flex-col max-h-[400px] overflow-y-auto custom-scrollbar">
          {messages.length === 0 ? (
            <div className="p-8 text-center text-[10px] text-white/75 italic font-mono">
              NO SYSTEM ALERTS
            </div>
          ) : (
            messages.map((msg, i) => (
              <div 
                key={`${msg.hash}-${i}`} 
                className={`grid grid-cols-[52px_80px_1fr] p-4 text-[10px] items-center border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors group font-mono ${msg.isNew ? 'bg-[#FFD600]/5' : ''}`}
              >
                <span className="text-white/75">{msg.timestamp}</span>
                <span className="text-[#FFD600] font-bold">{msg.hash}</span>
                <div className="flex items-center gap-3">
                  <span className="text-white/80 uppercase tracking-wide break-words min-w-0">{msg.text}</span>
                  {msg.isNew && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D32F2F] animate-pulse shadow-[0_0_8px_#D32F2F]" />
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SystemInbox;
