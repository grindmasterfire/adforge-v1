/**
 * UNIT 18.0: BREADLOOP ATTENTION THEATER (MOBILE-ONLY INTEGRATION)
 * Protocol: Responsive full-bleed stage layouts.
 * Updated: Removed legacy desktop max-width constraints on the inner main container.
 */
import React, { useState, useEffect, useRef } from 'react';
import RoomShell from './RoomShell';
import { useBrain } from '../logic/brainfile';

// Import sub-component nodes for Breadloop V2 Stage Routing
import { AdTheater } from './Breadloop/AdTheater';
import { LivenessGauntlet } from './Breadloop/LivenessGauntlet';
import { SponsorThankYou } from './Breadloop/SponsorThankYou';
import { WinnerCelebration } from './Breadloop/WinnerCelebration';
import { SealedRaffleResult } from './Breadloop/SealedRaffleResult';
import { BreadloopLobby } from './Breadloop/BreadloopLobby';
import { RaffleResult } from '../types/breadloop';
import { useBreadloopCurtain } from './Breadloop/useBreadloopCurtain';

type BreadloopStage =
  | 'SCHEDULE'
  | 'THEATER'
  | 'LIVENESS'
  | 'THANKYOU'
  | 'CELEBRATION'
  | 'RESULT';

/**
 * Breadloop
 * Purpose: Orchestrates Breadloop V2 stages, manages user route transitions, and serves as standard controller.
 * Params: None
 * Returns: Renders RoomShell encapsulation containing the active sub-module.
 * Canon Reference: Breadloop V2 Stage Orchestration with celebratory milestone checkpoints.
 */
const Breadloop: React.FC = () => {
  const { acolyte } = useBrain();
  
  // Core stage and window state buckets
  const [stage, setStage] = useState<BreadloopStage>('SCHEDULE');
  const [sessionResult, setSessionResult] = useState<RaffleResult | null>(null);
  const [livenessPassed, setLivenessPassed] = useState<boolean>(false);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [activeWindowEnd, setActiveWindowEnd] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Server-backed curtain: if the user arrives (or is routed here) after their
  // window's curtain, open straight into the theater — once per window.
  const curtain = useBreadloopCurtain(acolyte?.uid);
  const autoLaunchedRef = useRef<string | null>(null);
  useEffect(() => {
    if (curtain.phase !== 'SHOWTIME' || autoLaunchedRef.current === curtain.windowId) return;
    autoLaunchedRef.current = curtain.windowId;
    if (stage === 'SCHEDULE') {
      setActiveWindowId(curtain.windowId);
      setStage('THEATER');
    }
  }, [curtain, stage]);

  /**
   * handleSeatConfirmed
   * Purpose: Tracks the validated sealed room ID and expiry countdown assigned from Lobby.
   */
  const handleSeatConfirmed = (windowId: string, windowEnd: string) => {
    setActiveWindowId(windowId);
    setActiveWindowEnd(windowEnd);
  };

  /**
   * handleWindowExpired
   * Purpose: Triggered upon lobby countdown closure to launch theater viewer mode.
   */
  const handleWindowExpired = () => {
    if (stage === 'SCHEDULE') {
      setStage('THEATER');
    }
  };

  /**
   * handleLivenessTrigger
   * Purpose: Displaces player focus dynamically to verification gauntlet when challenge spawns.
   */
  const handleLivenessTrigger = () => {
    setStage('LIVENESS');
  };

  /**
   * handleLivenessSuccess
   * Purpose: Restores focus to the ongoing sponsor streams once human liveness validation clears.
   */
  const handleLivenessSuccess = () => {
    setLivenessPassed(true);
    setStage('THEATER');
  };

  /**
   * handleLivenessFailure
   * Purpose: Resets and voids active progress if verification gauntlet fails.
   */
  const handleLivenessFailure = () => {
    setLivenessPassed(false);
    setError('Liveness verification expired or invalid. Ad exposure has been voided.');
    setStage('SCHEDULE');
  };

  /**
   * handleTheaterComplete
   * Purpose: Transitions state from completed system exposure to thanking sponsors and monitoring room status.
   */
  const handleTheaterComplete = () => {
    setStage('THANKYOU');
  };

  /**
   * handleRaffleResult
   * Purpose: Processes the finalized sealed room ledger.
   * Winners view the gold celebratory screen first; non-credited participants proceed to direct loss logs.
   */
  const handleRaffleResult = (result: RaffleResult) => {
    setSessionResult(result);
    if (result.won) {
      setStage('CELEBRATION');
    } else {
      setStage('RESULT');
    }
  };

  /**
   * handleResultDismiss
   * Purpose: Cleans up all context parameters of resolved window event, allowing next scheduler loop registration.
   */
  const handleResultDismiss = () => {
    setSessionResult(null);
    setLivenessPassed(false); // next window must pause for its own liveness check
    setActiveWindowId(null);
    setActiveWindowEnd(null);
    setStage('SCHEDULE');
  };

  /**
   * handleExitSession
   * Purpose: Direct safe abandonment option of active theater back to timeline schedule lobby.
   */
  const handleExitSession = () => {
    setLivenessPassed(false);
    setError(null);
    setStage('SCHEDULE');
  };

  return (
    <RoomShell title="BREADLOOP">
      <div className="flex flex-col h-full w-full relative min-h-[50vh] p-4 text-center justify-center items-center">
        {acolyte ? (
          <div className="w-full py-12 animate-in fade-in duration-500">
            {/* Mobile-only layout optimization: removed legacy desktop max-width constraint to prevent horizontal clipping */}
            
            {stage === 'SCHEDULE' && (
              <BreadloopLobby
                acolyte={acolyte}
                onSeatConfirmed={handleSeatConfirmed}
                onWindowExpired={handleWindowExpired}
              />
            )}

            {/* Theater stays mounted under the liveness check so the video only
                pauses; unmounting it restarted playback at ad 1 and re-fired the check */}
            {(stage === 'THEATER' || stage === 'LIVENESS') && (
              <AdTheater
                windowId={activeWindowId}
                onLivenessTrigger={handleLivenessTrigger}
                onTheaterComplete={handleTheaterComplete}
                livenessPassed={livenessPassed}
                onExitSession={handleExitSession}
              />
            )}

            {stage === 'LIVENESS' && (
              <div className="fixed inset-0 z-[7500] bg-[#0A0A0F]/95 overflow-y-auto flex items-center justify-center p-4">
                <LivenessGauntlet
                  windowId={activeWindowId}
                  onSuccess={handleLivenessSuccess}
                  onFailure={handleLivenessFailure}
                />
              </div>
            )}

            {stage === 'THANKYOU' && activeWindowId && (
              <SponsorThankYou
                acolyte={acolyte}
                windowId={activeWindowId}
                onRaffleResult={handleRaffleResult}
              />
            )}

            {stage === 'CELEBRATION' && sessionResult && (
              <WinnerCelebration
                prizeCoins={sessionResult.prizeCoins}
                result={sessionResult}
                onContinue={() => setStage('RESULT')}
              />
            )}

            {stage === 'RESULT' && sessionResult && (
              <SealedRaffleResult
                result={sessionResult}
                onDismiss={handleResultDismiss}
              />
            )}

          </div>
        ) : (
          <div className="flex flex-col gap-3 font-mono text-center">
            <span className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
            <span className="text-[10px] text-white/75 uppercase font-black tracking-widest mt-2">
              SIGNAL_SYNAPSE_TUNING...
            </span>
          </div>
        )}
      </div>
    </RoomShell>
  );
};

export default Breadloop;
