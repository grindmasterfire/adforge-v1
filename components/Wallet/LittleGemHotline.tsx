import React, { useState, useRef, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { collection, query, where, orderBy, limit, limitToLast, onSnapshot, doc, updateDoc } from '@firebase/firestore';
import { db, callFunction, handleFirestoreError, OperationType } from '../../logic/firebase';
import { HotlineSessionHistory } from './HotlineSessionHistory';
import { HotlinePanel } from './HotlinePanel';

interface ChatMessage {
  id: string;
  sender: 'USER' | 'LITTLE_GEM' | 'OFFICE';
  text: string;
  timestamp: string;
  read?: boolean;
}

const todayStr = () => new Date().toISOString().split('T')[0];

const formatTime = (ts: any): string => {
  if (!ts) return '00:00';
  if (typeof ts.toDate === 'function') return ts.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (ts instanceof Date) return ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (typeof ts === 'number') return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (typeof ts === 'string') return ts;
  return '00:00';
};

/**
 * LITTLE_GEM_HOTLINE - THE LIVE WIRE
 * Direct communication bridge between Acolyte and the Office.
 * Session-scoped: a session is reused for the full UTC calendar day
 * (see functions/src/littleGemSession.ts). Past sessions render below via
 * HotlineSessionHistory.
 */
const LittleGemHotline: React.FC = () => {
  const { acolyte } = useBrain();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Cutoff for "current visit" — messages from before this mount are hidden from the active view (still visible via PAST SESSIONS history).
  const viewStartRef = useRef<Date>(new Date());

  // 1. Find today's ACTIVE session. No orderBy needed — the server guarantees
  // at most one ACTIVE session exists at a time, so no composite index required
  // for this query specifically (unlike the CLOSED-session history query).
  useEffect(() => {
    if (!acolyte?.uid) return;

    const q = query(
      collection(db, `users/${acolyte.uid}/hotline_sessions`),
      where('status', '==', 'ACTIVE'),
      limit(1)
    );

    const unsub = onSnapshot(
      q,
      async (snapshot) => {
        if (snapshot.empty) {
          setActiveSessionId(null);
          return;
        }

        const sessionDoc = snapshot.docs[0];
        const data = sessionDoc.data();
        const openedAt = data.opened_at?.toDate ? data.opened_at.toDate() : new Date(data.opened_at);

        if (openedAt.toISOString().split('T')[0] !== todayStr()) {
          // Stale — opened before today. Close it now for display freshness;
          // the server independently re-applies this same check and lazily
          // creates a fresh session on the next message sent regardless.
          try {
            await callFunction('closeHotlineSession', { sessionId: sessionDoc.id });
          } catch (error) {
            // Stale session close failure is non-critical; server re-applies this check independently
          }
          setActiveSessionId(null);
          return;
        }

        setActiveSessionId(sessionDoc.id);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${acolyte.uid}/hotline_sessions`);
      }
    );

    return () => unsub();
  }, [acolyte?.uid]);

  // 2. Subscribe to the active session's messages once its ID is known
  useEffect(() => {
    if (!acolyte?.uid || !activeSessionId) {
      setMessages([]);
      return;
    }

    const path = `users/${acolyte.uid}/hotline_sessions/${activeSessionId}/messages`;
    // limitToLast (not limit) — fetches the most recent 50 messages, not the oldest 50.
    const q = query(collection(db, path), orderBy('timestamp', 'asc'), limitToLast(50));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        // Only surface messages sent during this visit — pre-mount history stays out of the active view.
        const loaded: ChatMessage[] = snapshot.docs.reduce<ChatMessage[]>((acc, docSnap) => {
          const data = docSnap.data();
          const tsDate = data.timestamp?.toDate ? data.timestamp.toDate() : new Date(data.timestamp);
          if (tsDate < viewStartRef.current) return acc;
          acc.push({
            id: docSnap.id,
            sender: data.sender || 'LITTLE_GEM',
            text: data.text || '',
            timestamp: formatTime(data.timestamp),
            read: typeof data.read === 'boolean' ? data.read : true
          });
          return acc;
        }, []);

        // Fallback welcoming message if this session has no messages yet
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
  }, [acolyte?.uid, activeSessionId]);

  // 3. TRIGGER MARK AS READ ACTION ON INCOMING MESSAGES
  useEffect(() => {
    if (!acolyte?.uid || !activeSessionId || messages.length === 0) return;

    messages.forEach(async (msg) => {
      // Only update unread LITTLE_GEM messages
      if (msg.sender === 'LITTLE_GEM' && msg.read === false && msg.id !== 'WELCOME-INIT') {
        try {
          const ref = doc(db, `users/${acolyte.uid}/hotline_sessions/${activeSessionId}/messages`, msg.id);
          await updateDoc(ref, { read: true });
        } catch (error) {
          // Mark-as-read failure is non-critical; message remains unread until next session load
        }
      }
    });
  }, [acolyte?.uid, activeSessionId, messages]);

  // 4. AUTO-SCROLL TO BOTTOM
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // 5. CALL THE CLOUD FUNCTION TRANSCEIVER
  const handleSend = async () => {
    if (!input.trim() || !acolyte?.uid || loading) return;

    const messageContent = input;
    setInput('');
    setLoading(true);

    try {
      await callFunction('littleGemHotline', { message: messageContent });
      setHasError(false);
    } catch (err: any) {
      setHasError(true); // hasError surfaces the connection error state in HotlinePanel
    } finally {
      setLoading(false);
    }
  };

  // 6. CLOSE THE ACTIVE SESSION AND RESET THE VIEW ON DEMAND
  const handleNewSession = async () => {
    if (!activeSessionId) return;
    const sessionToClose = activeSessionId;
    // Clear optimistically so the UI resets instantly even if the close call fails server-side.
    setMessages([]);
    setActiveSessionId(null);
    try {
      await callFunction('closeHotlineSession', { sessionId: sessionToClose });
    } catch (error) {
      // Close failure is non-critical; optimistic reset already cleared the view above
    }
  };

  return (
    <>
      <HotlinePanel
        messages={messages}
        loading={loading}
        hasError={hasError}
        input={input}
        setInput={setInput}
        onSend={handleSend}
        scrollRef={scrollRef}
        activeSessionId={activeSessionId}
        onNewSession={handleNewSession}
      />
      {acolyte?.uid && <HotlineSessionHistory uid={acolyte.uid} />}
    </>
  );
};

export default LittleGemHotline;
