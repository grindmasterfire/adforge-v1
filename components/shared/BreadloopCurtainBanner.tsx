import React, { useEffect, useRef } from 'react';
import { useBrain } from '../../logic/brainfile';
import { ViewState } from '../../types';
import { useBreadloopCurtain } from '../Breadloop/useBreadloopCurtain';

const WARNING_MS = 60 * 1000;

/**
 * BreadloopCurtainBanner
 * Rendered by App above every room so a seated user can't miss curtain time.
 * Counts down while seated, escalates in the final minute, and at curtain
 * routes the user into the Breadloop theater from wherever they are.
 */
export const BreadloopCurtainBanner: React.FC = () => {
  const { acolyte, view, setView } = useBrain();
  const curtain = useBreadloopCurtain(acolyte?.uid);
  // One auto-takeover and one buzz per window, so leaving the show isn't fought
  const takenOverRef = useRef<string | null>(null);
  const warnedRef = useRef<string | null>(null);

  const inWarning = curtain.phase === 'WAITING' && curtain.msLeft <= WARNING_MS;

  useEffect(() => {
    if (curtain.phase !== 'SHOWTIME' || takenOverRef.current === curtain.windowId) return;
    takenOverRef.current = curtain.windowId;
    if (view !== ViewState.BREADLOOP) setView(ViewState.BREADLOOP);
  }, [curtain, view, setView]);

  useEffect(() => {
    if (!inWarning || curtain.phase !== 'WAITING' || warnedRef.current === curtain.windowId) return;
    warnedRef.current = curtain.windowId;
    // Vibration is best-effort; unsupported browsers simply ignore it
    try { navigator.vibrate?.([200, 100, 200]); } catch { /* no-op */ }
  }, [inWarning, curtain]);

  if (curtain.phase === 'NONE' || view === ViewState.BREADLOOP) return null;

  let label: string;
  if (curtain.phase === 'SHOWTIME') {
    label = 'BREADLOOP IS LIVE — TAP TO RETURN TO YOUR SEAT';
  } else {
    const secs = Math.max(0, Math.ceil(curtain.msLeft / 1000));
    const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    label = inWarning
      ? `BREADLOOP STARTS IN ${clock} — TAP TO TAKE YOUR SEAT`
      : `SEAT LOCKED — BREADLOOP STARTS IN ${clock}`;
  }

  const urgent = inWarning || curtain.phase === 'SHOWTIME';

  return (
    <button
      type="button"
      onClick={() => setView(ViewState.BREADLOOP)}
      className={`shrink-0 z-50 w-full px-4 py-3 font-mono text-[11px] font-black tracking-widest uppercase text-center ${
        urgent ? 'bg-[#D32F2F] text-white animate-pulse' : 'bg-[#FFD600] text-black'
      }`}
      id="breadloop-curtain-banner"
    >
      {label}
    </button>
  );
};
