import React, { useState, useEffect, useRef } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, callFunction, handleFirestoreError, OperationType } from '../../logic/firebase';
import { AcolyteData } from '../../types';
import { BreadloopLobbyChat } from './BreadloopLobbyChat';
import { BreadloopLobbyToast } from './BreadloopLobbyToast';
import { BreadloopLobbyHud } from './BreadloopLobbyHud';
import { useBreadloopLobbyStats } from './useBreadloopLobbyStats';

interface BreadloopLobbyProps {
  acolyte: AcolyteData;
  onSeatConfirmed: (windowId: string, windowEnd: string) => void;
  onWindowExpired: () => void;
}

const getWindowId = (now: Date): string => {
  const y = now.getUTCFullYear();
  const mo = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const h = String(now.getUTCHours()).padStart(2, '0');
  const m = String(Math.floor(now.getUTCMinutes() / 10) * 10).padStart(2, '0');
  return `${y}-${mo}-${d}-${h}-${m}`;
};

/**
 * BreadloopLobby
 * Purpose: Manages user countdown states, coordinates seat confirmations,
 *          subscribes to Firestore feeds, and embeds modular lobby sub-components.
 * Canon Reference: Breadloop V2 Schedule / Lobby Stage.
 * Fix: confirmedWindowId freezes the server-returned window ID so Effect #5
 *      cannot overwrite parent state when the UTC 10-minute boundary rolls over.
 */
export const BreadloopLobby: React.FC<BreadloopLobbyProps> = ({
  acolyte,
  onSeatConfirmed,
  onWindowExpired,
}) => {
  const [countdown, setCountdown] = useState('10:00');
  const [currentWindowId, setCurrentWindowId] = useState('');
  // confirmedWindowId: frozen to the server-returned window ID on first confirmation.
  // Never updated after set — prevents Effect #5 from re-firing when UTC window rolls.
  const [confirmedWindowId, setConfirmedWindowId] = useState<string | null>(null);
  const [seatCount, setSeatCount] = useState(0);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [chatRoomId, setChatRoomId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { missedCount, missedCoins, cooldownTimeLeft } = useBreadloopLobbyStats(acolyte);

  // Boolean ref: true once parent has been notified. Never reset within a session.
  const hasNotifiedRef = useRef(false);

  // Effect 3: Keep 10-minute countdown synced to UTC window boundary.
  useEffect(() => {
    const runTimer = () => {
      const now = new Date();
      const currentId = getWindowId(now);
      setCurrentWindowId(currentId);

      const startOfCurrentWindowUtc = Date.UTC(
        now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(),
        now.getUTCHours(), Math.floor(now.getUTCMinutes() / 10) * 10,
        0, 0
      );
      const endOfCurrentWindowUtc = startOfCurrentWindowUtc + 10 * 60 * 1000;
      const remainingMs = endOfCurrentWindowUtc - Date.now();

      if (remainingMs <= 0) {
        setCountdown('00:00');
        if (isConfirmed) onWindowExpired();
      } else {
        const mins = Math.floor(remainingMs / 60000);
        const secs = Math.floor((remainingMs % 60000) / 1000);
        setCountdown(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
      }
    };

    runTimer();
    const interval = setInterval(runTimer, 1000);
    return () => clearInterval(interval);
  }, [isConfirmed, onWindowExpired]);

  // Effect 4: Firestore real-time feeds — window seat count + seat existence check.
  // Uses confirmedWindowId when available (page-refresh path) else currentWindowId.
  useEffect(() => {
    const wid = confirmedWindowId || currentWindowId;
    if (!wid) return;

    const windowRef = doc(db, 'breadloop_windows', wid);
    const windowUnsub = onSnapshot(
      windowRef,
      (snap) => {
        setSeatCount(snap.exists() ? (snap.data().seat_count || 0) : 0);
      },
      (err) => { handleFirestoreError(err, OperationType.GET, `breadloop_windows/${wid}`); }
    );

    const seatRef = doc(db, 'breadloop_windows', wid, 'seats', acolyte.uid);
    const seatUnsub = onSnapshot(
      seatRef,
      (seatSnap) => {
        if (seatSnap.exists()) {
          setIsConfirmed(true);
          // Page-refresh recovery: freeze confirmedWindowId from Firestore if not yet set.
          if (!confirmedWindowId) setConfirmedWindowId(wid);
          const data = seatSnap.data();
          if (data?.chat_room_id) setChatRoomId(data.chat_room_id);
        }
      },
      (err) => { handleFirestoreError(err, OperationType.GET, `breadloop_windows/${wid}/seats/${acolyte.uid}`); }
    );

    return () => {
      windowUnsub();
      seatUnsub();
    };
  }, [confirmedWindowId, currentWindowId, acolyte.uid]);

  // Effect 5: Notify parent of the confirmed window ID exactly once.
  // Depends on confirmedWindowId (frozen) — NOT currentWindowId — so UTC boundary
  // roll-overs can never overwrite the parent's activeWindowId with a wrong window.
  useEffect(() => {
    if (isConfirmed && confirmedWindowId && !hasNotifiedRef.current) {
      hasNotifiedRef.current = true;
      // Parse windowEnd from the frozen window ID string (YYYY-MM-DD-HH-MM).
      const [y, mo, d, h, m] = confirmedWindowId.split('-').map(Number);
      const windowStart = Date.UTC(y, mo - 1, d, h, m, 0, 0);
      const windowEnd = new Date(windowStart + 10 * 60 * 1000).toISOString();
      onSeatConfirmed(confirmedWindowId, windowEnd);
    }
  }, [isConfirmed, confirmedWindowId, onSeatConfirmed]);

  const handleConfirmSeat = async () => {
    setIsConfirming(true);
    setError(null);
    try {
      const response: any = await callFunction('confirmBreadloopSeat');
      if (response) {
        const { windowId, windowEnd, chatRoomId: resChatRoomId } = response;
        // Mark notified BEFORE state changes to guard against Effect #5 double-fire.
        hasNotifiedRef.current = true;
        setConfirmedWindowId(windowId); // freeze the server-returned window ID
        setIsConfirmed(true);
        setChatRoomId(resChatRoomId);
        onSeatConfirmed(windowId, windowEnd);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to confirm seat. Transient connection error.'); // displayed in red error banner above confirm button
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      <BreadloopLobbyToast missedCount={missedCount} missedCoins={missedCoins} />

      {error && (
        <div className="w-full bg-red-950/40 border border-[#D32F2F]/30 rounded text-[#D32F2F] text-xs px-4 py-3 mb-6 text-left">
          {error}
        </div>
      )}

      <BreadloopLobbyHud countdown={countdown} seatCount={seatCount} />

      <div className="w-full flex flex-col items-center mb-6">
        {cooldownTimeLeft ? (
          <div className="w-full flex flex-col items-center p-4 bg-yellow-950/20 border border-[#FFD600]/10 rounded-lg text-center font-mono">
            <div className="text-[#FFD600] font-black text-2xl tracking-wider mb-1">{cooldownTimeLeft}</div>
            <div className="text-[10px] text-white/40 uppercase tracking-widest">NEXT ELIGIBLE SESSION IN {cooldownTimeLeft}</div>
          </div>
        ) : acolyte.breadloop_today && acolyte.breadloop_today >= 6 ? (
          <div className="w-full flex flex-col items-center p-4 bg-red-950/20 border border-[#D32F2F]/20 rounded-lg text-center text-[#D32F2F] font-mono">
            <div className="font-black text-xs tracking-widest uppercase">DAILY LIMIT REACHED — RESETS MIDNIGHT UTC</div>
          </div>
        ) : !isConfirmed ? (
          <div className="w-full text-center">
            <button
              onClick={handleConfirmSeat}
              disabled={isConfirming}
              className="w-full bg-[#FF6D00] hover:bg-[#FFD600] text-white hover:text-[#101014] font-black tracking-widest uppercase py-3 border border-transparent rounded cursor-pointer disabled:bg-white/5 disabled:text-white/20 disabled:cursor-not-allowed transition-all font-mono text-sm loading-none"
            >
              {isConfirming ? 'RESERVING SEAT...' : 'CONFIRM MY SEAT'}
            </button>
            <div className="text-[10px] text-white/40 uppercase tracking-widest mt-2 font-mono">ONCE CONFIRMED YOU CANNOT LEAVE THIS SESSION</div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center p-4 bg-green-950/20 border border-[#1DE9B6]/10 rounded-lg text-center font-mono">
            <div className="text-[#FFD600] font-black text-sm tracking-widest uppercase">[ SEAT CONFIRMED — CURTAIN RISES IN {countdown} ]</div>
            <div className="text-[10px] text-white/40 uppercase tracking-widest mt-1">YOUR 4-HOUR CLOCK IS NOW RUNNING</div>
          </div>
        )}
      </div>

      {isConfirmed && chatRoomId && (
        <BreadloopLobbyChat acolyte={acolyte} chatRoomId={chatRoomId} seatCount={seatCount} />
      )}
    </div>
  );
};
