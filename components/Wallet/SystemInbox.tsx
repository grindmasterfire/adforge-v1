import React, { useState, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { collection, query, orderBy, limit, onSnapshot } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

interface SystemMessage {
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

  // Format timestamp helper for both notification streams
  const formatTimestamp = (data: any): string => {
    let formattedTime = '00:00:00';
    if (data.timestamp) {
      if (typeof data.timestamp.toDate === 'function') {
        const date = data.timestamp.toDate();
        formattedTime = date.toLocaleTimeString('en-US', { hour12: false });
      } else if (data.timestamp instanceof Date) {
        formattedTime = data.timestamp.toLocaleTimeString('en-US', { hour12: false });
      } else if (typeof data.timestamp === 'number') {
        formattedTime = new Date(data.timestamp).toLocaleTimeString('en-US', { hour12: false });
      } else if (typeof data.timestamp === 'string') {
        formattedTime = data.timestamp;
      }
    }
    return formattedTime;
  };

  const mapToSystemMessage = (docSnap: any): SystemMessage => {
    const data = docSnap.data();
    return {
      timestamp: formatTimestamp(data),
      hash: data.hash || docSnap.id.slice(0, 10).toUpperCase(),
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
      merged.sort((a, b) => {
        const timeA = a.timestamp.split(':').map(Number);
        const timeB = b.timestamp.split(':').map(Number);
        const msA = timeA[0] * 3600000 + timeA[1] * 60000 + timeA[2] * 1000;
        const msB = timeB[0] * 3600000 + timeB[1] * 60000 + timeB[2] * 1000;
        return msB - msA;
      });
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
        <div className="grid grid-cols-[100px_120px_1fr] bg-black/40 p-4 text-[9px] font-black text-white/65 uppercase tracking-widest border-b border-white/10 font-mono">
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
                key={i} 
                className={`grid grid-cols-[100px_120px_1fr] p-4 text-[10px] items-center border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition-colors group font-mono ${msg.isNew ? 'bg-[#FFD600]/5' : ''}`}
              >
                <span className="text-white/75">{msg.timestamp}</span>
                <span className="text-[#FFD600] font-bold">{msg.hash}</span>
                <div className="flex items-center gap-3">
                  <span className="text-white/80 uppercase tracking-wide truncate">{msg.text}</span>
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
