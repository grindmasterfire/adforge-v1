import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, getDocs } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';

interface SessionSummary {
  id: string;
  opened_at: string;
  message_count: number;
  first_user_message: string;
}

interface CardMessage {
  id: string;
  sender: string;
  text: string;
}

interface HotlineSessionCardProps {
  uid: string;
  session: SessionSummary;
  expanded: boolean;
  onToggle: () => void;
}

/**
 * HotlineSessionCard
 * Purpose: Collapsed preview of one closed hotline session; expands to a
 * read-only message thread, fetched lazily on first expand (not eagerly
 * for every card in the history list).
 */
export const HotlineSessionCard: React.FC<HotlineSessionCardProps> = ({ uid, session, expanded, onToggle }) => {
  const [thread, setThread] = useState<CardMessage[] | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);

  useEffect(() => {
    if (!expanded || thread !== null) return;

    const loadThread = async () => {
      setLoadingThread(true);
      const path = `users/${uid}/hotline_sessions/${session.id}/messages`;
      try {
        const snap = await getDocs(query(collection(db, path), orderBy('timestamp', 'asc')));
        setThread(snap.docs.map((d) => ({
          id: d.id,
          sender: d.data().sender || 'LITTLE_GEM',
          text: d.data().text || ''
        })));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
        setThread([]);
      } finally {
        setLoadingThread(false);
      }
    };

    loadThread();
  }, [expanded, thread, uid, session.id]);

  return (
    <div className="bg-black/30 border border-white/5 rounded-[8px] overflow-hidden">
      <button onClick={onToggle} className="w-full flex justify-between items-center p-3 text-left cursor-pointer">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[9px] text-white/75 uppercase font-mono">{session.opened_at} — {session.message_count} MESSAGES</span>
          <span className="text-[10px] text-white/70 truncate">{session.first_user_message || '(no message)'}</span>
        </div>
        <span className="text-white/65 text-xs shrink-0 pl-2">{expanded ? '−' : '+'}</span>
      </button>

      {expanded && (
        <div className="border-t border-white/5 p-3 flex flex-col gap-2 max-h-[240px] overflow-y-auto">
          {loadingThread && <span className="text-[9px] text-white/60 uppercase">Loading...</span>}
          {thread?.map((m) => (
            <div key={m.id} className={`flex flex-col ${m.sender === 'USER' ? 'items-end' : 'items-start'}`}>
              <span className="text-[7px] text-white/60 uppercase">{m.sender === 'LITTLE_GEM' ? 'MS. GEMS' : m.sender}</span>
              <p className="text-[10px] text-white/70">{m.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
