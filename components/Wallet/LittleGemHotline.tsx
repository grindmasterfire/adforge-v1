import React, { useState, useRef, useEffect } from 'react';
import { useBrain } from '../../logic/brainfile';
import { collection, query, where, orderBy, limit, onSnapshot, doc, updateDoc, getDoc } from '@firebase/firestore';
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

// Mirrors the server-side cap in functions/src/littleGemRateLimit.ts.
const DAILY_CALL_CAP = 10;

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
  const [atDailyCap, setAtDailyCap] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const checkRateLimitStatus = async (uid: string) => {
    try {
      const usageSnap = await getDoc(doc(db, `users/${uid}/ai_usage/hotline`));
      if (!usageSnap.exists()) {
        setAtDailyCap(false);
        return;
      }
      const data = usageSnap.data();
      setAtDailyCap(data.date === todayStr() && (data.count || 0) >= DAILY_CALL_CAP);
    } catch (error) {
      console.error('[HOTLINE] Error checking rate limit status:', error);
    }
  };

  useEffect(() => {
    if (!acolyte?.uid) return;
    checkRateLimitStatus(acolyte.uid);
  }, [acolyte?.uid]);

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
            console.error('[HOTLINE] Error closing stale session:', error);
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
    const q = query(collection(db, path), orderBy('timestamp', 'asc'), limit(50));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const loaded: ChatMessage[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            sender: data.sender || 'LITTLE_GEM',
            text: data.text || '',
            timestamp: formatTime(data.timestamp),
            read: typeof data.read === 'boolean' ? data.read : true
          };
        });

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
          console.error('[HOTLINE] Error marking message read:', error);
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
    } catch (err: any) {
      console.error('[HOTLINE] failed calling littleGemHotline:', err.message);
    } finally {
      setLoading(false);
      // Re-check after send resolves, not just on mount — otherwise the dot goes stale
      // the moment a send trips the daily cap mid-session.
      if (acolyte?.uid) checkRateLimitStatus(acolyte.uid);
    }
  };

  return (
    <>
      <HotlinePanel
        messages={messages}
        loading={loading}
        atDailyCap={atDailyCap}
        input={input}
        setInput={setInput}
        onSend={handleSend}
        scrollRef={scrollRef}
      />
      {acolyte?.uid && <HotlineSessionHistory uid={acolyte.uid} />}
    </>
  );
};

export default LittleGemHotline;
