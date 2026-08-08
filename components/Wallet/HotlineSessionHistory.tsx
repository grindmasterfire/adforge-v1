import React, { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, startAfter, getDocs, QueryDocumentSnapshot, DocumentData } from '@firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { HotlineSessionCard } from './HotlineSessionCard';

interface SessionSummary {
  id: string;
  opened_at: string;
  message_count: number;
  first_user_message: string;
}

interface HotlineSessionHistoryProps {
  uid: string;
}

const PAGE_SIZE = 5;

const formatDate = (ts: any): string => {
  const date = ts?.toDate ? ts.toDate() : new Date(ts);
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

/**
 * HotlineSessionHistory
 * Purpose: Closed hotline sessions, paginated 5 at a time via a "Load More"
 * button. Requires the status+opened_at composite index (firestore.indexes.json).
 */
export const HotlineSessionHistory: React.FC<HotlineSessionHistoryProps> = ({ uid }) => {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadPage = async (cursor: QueryDocumentSnapshot<DocumentData> | null) => {
    setLoadingMore(true);
    try {
      const constraints = [
        where('status', '==', 'CLOSED'),
        orderBy('opened_at', 'desc'),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(PAGE_SIZE)
      ];
      const snap = await getDocs(query(collection(db, `users/${uid}/hotline_sessions`), ...constraints));
      const loaded: SessionSummary[] = snap.docs.map((d) => ({
        id: d.id,
        opened_at: formatDate(d.data().opened_at),
        message_count: d.data().message_count || 0,
        first_user_message: d.data().first_user_message || ''
      }));
      setSessions((prev) => (cursor ? [...prev, ...loaded] : loaded));
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/hotline_sessions`);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setSessions([]);
    setLastDoc(null);
    setHasMore(true);
    loadPage(null);
  }, [uid]);

  return (
    <div className="flex flex-col gap-3 mt-4">
      <span className="text-[9px] text-white/30 uppercase font-black tracking-widest px-1">Past Sessions</span>

      {sessions.map((s) => (
        <HotlineSessionCard
          key={s.id}
          uid={uid}
          session={s}
          expanded={expandedId === s.id}
          onToggle={() => setExpandedId(expandedId === s.id ? null : s.id)}
        />
      ))}

      {sessions.length === 0 && !loadingMore && (
        <div className="text-[9px] text-white/20 uppercase text-center py-4 font-mono">No past sessions yet.</div>
      )}

      {hasMore && (
        <button
          onClick={() => loadPage(lastDoc)}
          disabled={loadingMore}
          className="text-[9px] text-[#FFD600]/70 hover:text-[#FFD600] uppercase font-black tracking-widest py-2 disabled:opacity-40 cursor-pointer"
        >
          {loadingMore ? 'Loading...' : 'Load More'}
        </button>
      )}
    </div>
  );
};
