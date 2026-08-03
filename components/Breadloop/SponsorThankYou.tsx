import React, { useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { AcolyteData } from '../../types';
import { RaffleResult } from '../../types/breadloop';

interface SponsorThankYouProps {
  acolyte: AcolyteData;
  windowId: string | null;
  onRaffleResult: (result: RaffleResult) => void;
}

/**
 * SponsorThankYou
 * Purpose: Renders sponsor recognition and listens live to active sealed room state countdown and closure.
 * Params: acolyte (profile), windowId (active room reference), onRaffleResult (outcome callback).
 * Canon Reference: Breadloop V2 Sealed Room — Pass 3 Group Waterfall.
 */
export const SponsorThankYou: React.FC<SponsorThankYouProps> = ({
  acolyte,
  windowId,
  onRaffleResult,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [seatCount, setSeatCount] = useState<number>(0);

  const sponsors = [
    { name: "ADFORGE COGENERATION ALLIANCE", focus: "Sustainable decentralized ledger computation" },
    { name: "SILICON INTEGRITY INITIATIVE", focus: "Zero-latency anti-bot analytics and proofing" },
    { name: "SOLARIS SPECTRUM ENERGY", focus: "Sovereign solar microgrid funding & treaties" }
  ];

  useEffect(() => {
    if (!windowId) {
      setError("No active window specified.");
      return;
    }

    let active = true;
    const docRef = doc(db, 'breadloop_windows', windowId);

    // Subscribe to the active window live to catch the server's closeBreadloopWindow settlement
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (!active) return;

      if (snapshot.exists()) {
        const data = snapshot.data();

        // Dynamically track seats in the lobby ledger
        if (typeof data.seat_count === 'number') {
          setSeatCount(data.seat_count);
        }

        // The moment status changes to CLOSED, cleave has finished server-side
        if (data.status === 'CLOSED') {
          active = false;
          unsubscribe(); // Stop subscription to avoid redundant reads

          const winnerUid = data.winner_uid;
          const won = winnerUid === acolyte.uid;

          onRaffleResult({
            won,
            prizeCoins: data.prize_coins ?? 0,
            potCoins: data.pot_coins ?? 0,
            vaultCoins: data.vault_coins ?? 0,
            platformCoins: data.platform_coins ?? 0,
            winningTicketHash: data.winning_ticket_hash ?? '',
            drumHash: data.drum_hash ?? '',
            seatCount: data.seat_count ?? 1
          });
        }
      } else {
        setError("Sealed window document not found on ledger.");
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, `breadloop_windows/${windowId}`);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [windowId, acolyte.uid, onRaffleResult]);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-6 font-mono text-left animate-in slide-in-from-bottom-8 duration-500" id="sponsor-thankyou-node">
      {/* SPONSOR REPRESENTATIVE DOCK */}
      <div className="border border-white/10 bg-[#21222C] rounded-[16px] overflow-hidden p-6 flex flex-col gap-4 relative">
        <div className="absolute top-0 right-0 h-20 w-20 bg-gradient-to-bl from-[#FF6D00]/10 to-transparent pointer-events-none" />
        
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-[#FF6D00] uppercase font-black tracking-[0.4em]">
            EXPOSURE_COMPLETED // SUCCESS
          </span>
          <h2 className="text-xl font-black uppercase tracking-wider text-white">
            SPONSOR TRIBUTE DOCK
          </h2>
        </div>

        <p className="text-[11px] text-white/50 leading-relaxed uppercase">
          Your ad exposure stream has successfully finished. This reward cycle is fully sponsored and funded by our cooperative consensus allies. Stand by as the sealed room executes settlement.
        </p>

        {/* LIST OF SPONSORS */}
        <div className="flex flex-col gap-3 mt-2 border-t border-white/5 pt-4">
          <span className="text-[8px] text-white/40 uppercase font-black tracking-widest">
            SPONSOR ALLIES IN THIS CYCLE
          </span>
          {sponsors.map((sp, idx) => (
            <div key={idx} className="flex gap-4 items-start bg-white/[0.01] border border-white/5 p-3 rounded-[8px]" id={`sponsor-card-${idx}`}>
              <div className="text-[10px] bg-[#FF6D00]/10 text-[#FF6D00] border border-[#FF6D00]/20 h-5 w-5 flex items-center justify-center rounded font-extrabold select-none">
                0{idx + 1}
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-white/80 font-black tracking-widest uppercase">
                  {sp.name}
                </span>
                <span className="text-[9px] text-white/30 font-semibold uppercase mt-0.5">
                  {sp.focus}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SEALED ROOM ACTIVE STATUS - GOLD border card */}
      {error ? (
        <div className="border border-[#D32F2F]/40 bg-[#21222C] p-5 rounded-[12px] text-center" id="thankyou-error">
          <span className="text-xs text-[#D32F2F] tracking-widest uppercase font-black">
            SYSTEM DISCREPANCY DETECTED
          </span>
          <p className="text-[10px] text-white/60 uppercase mt-2">{error}</p>
        </div>
      ) : (
        <div className="border border-[#FFD600]/40 bg-[#21222C] p-6 rounded-[12px] flex flex-col items-center gap-4 text-center justify-center relative shadow-[0_0_15px_rgba(255,214,0,0.05)]" id="thankyou-active-pulp">
          <span className="text-[11px] text-[#FFD600] font-black uppercase tracking-[0.2em]">
            {/* Bracket label removed — plain text only per standing rule */}
            SEALED ROOM IS ACTIVE
          </span>
          
          <p className="text-[10px] text-white/80 font-semibold uppercase tracking-wider">
            THE SPONSORS THANK YOU FOR WATCHING.
          </p>

          <div className="flex gap-2 items-center justify-center my-1">
            {/* Spinning Loader */}
            <div className="w-5 h-5 border-2 border-[#FFD600]/30 border-t-[#FFD600] rounded-full animate-spin" />
            <span className="text-[11px] text-[#FFD600] font-bold tracking-widest uppercase animate-pulse">
              STANDING BY FOR RAFFLE RESULT...
            </span>
          </div>

          <div className="border-t border-white/5 w-full pt-3 flex flex-col gap-1">
            <span className="text-[9px] text-white/40 uppercase tracking-widest">
              75/15/10 CLEAVE IN PROGRESS
            </span>
            <span className="text-[9px] text-[#FF6D00] uppercase font-black tracking-widest">
              ONE WINNER WILL BE SELECTED FROM {seatCount} CONFIRMED SEATS
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
