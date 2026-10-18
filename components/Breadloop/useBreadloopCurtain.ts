import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { getWindowId } from './getWindowId';

const WINDOW_MS = 10 * 60 * 1000;
// How long after curtain a seat holder may still start the show. Their
// liveness check then lands ~2 min into the show; breadloopRecord.ts accepts it
// up to 330s after curtain and breadloopClose.ts draws at 6 min.
export const CLIENT_SHOW_GRACE_MS = 3 * 60 * 1000;

export type BreadloopCurtain =
  | { phase: 'NONE' }
  | { phase: 'WAITING'; windowId: string; msLeft: number }
  | { phase: 'SHOWTIME'; windowId: string };

// Tagged with the window it was read for: at a 10-minute rollover the IDs change
// before the new snapshots land, and an untagged seat would be read against the
// wrong window (e.g. last window's seat shown as WAITING for the next one).
interface SeatState { windowId: string; exists: boolean; livenessPassed: boolean }
const NO_SEAT: SeatState = { windowId: '', exists: false, livenessPassed: false };

/**
 * useBreadloopCurtain
 * App-wide read of the caller's Breadloop seat. All truth comes from the
 * server-written seat docs (breadloop_windows/{id}/seats/{uid}); the clock only
 * decides which window IDs to watch. WAITING = seated in the open window;
 * SHOWTIME = seated in the window that just closed, show not yet passed.
 */
export function useBreadloopCurtain(uid: string | undefined): BreadloopCurtain {
  const [now, setNow] = useState(() => Date.now());
  const [currentSeat, setCurrentSeat] = useState<SeatState>(NO_SEAT);
  const [prevSeat, setPrevSeat] = useState<SeatState>(NO_SEAT);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  const currentId = getWindowId(new Date(now));
  const prevId = getWindowId(new Date(now - WINDOW_MS));

  useEffect(() => {
    if (!uid) return;
    // IDs only change on a 10-minute boundary, so these re-subscribe rarely
    const watch = (wid: string, set: (s: SeatState) => void) =>
      onSnapshot(
        doc(db, 'breadloop_windows', wid, 'seats', uid),
        (snap) => set({
          windowId: wid,
          exists: snap.exists(),
          livenessPassed: snap.exists() && snap.data()?.liveness_passed === true
        }),
        (err) => handleFirestoreError(err, OperationType.GET, `breadloop_windows/${wid}/seats/${uid}`)
      );
    const unsubCurrent = watch(currentId, setCurrentSeat);
    const unsubPrev = watch(prevId, setPrevSeat);
    return () => { unsubCurrent(); unsubPrev(); };
  }, [uid, currentId, prevId]);

  // Window boundary derived from the ID's start minute, matching the server
  const [y, mo, d, h, m] = currentId.split('-').map(Number);
  const currentEnd = Date.UTC(y, mo - 1, d, h, m) + WINDOW_MS;
  const sincePrevEnd = now - (currentEnd - WINDOW_MS);

  // The just-closed window's seat may still sit in currentSeat until the prev
  // listener reports, so check both slots by window ID rather than by slot.
  const seatFor = (wid: string) =>
    [currentSeat, prevSeat].find(s => s.windowId === wid && s.exists);

  if (seatFor(currentId)) {
    return { phase: 'WAITING', windowId: currentId, msLeft: currentEnd - now };
  }
  const prev = seatFor(prevId);
  if (prev && !prev.livenessPassed && sincePrevEnd < CLIENT_SHOW_GRACE_MS) {
    return { phase: 'SHOWTIME', windowId: prevId };
  }
  return { phase: 'NONE' };
}
