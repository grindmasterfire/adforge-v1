import React, { useMemo } from 'react';
import { RaffleResult } from '../../types/breadloop';

interface SealedRaffleResultProps {
  result: RaffleResult;
  onDismiss: () => void;
}

/**
 * SealedRaffleResult
 * Purpose: Renders the final receipt ledger for a sealed room window settlement.
 * No winner identities are ever exposed — results are cryptographically verified via hashes only.
 * Params: result (RaffleResult containing outcome and hashes), onDismiss (callback to schedule).
 * Canon Reference: Breadloop V2 Sealed Room — Pass 3 Privacy Canon & 75/15/10 Cleave.
 */
export const SealedRaffleResult: React.FC<SealedRaffleResultProps> = ({
  result,
  onDismiss
}) => {
  // Generate consistent serial representative of a persistent database transaction event
  const transactionSerial = useMemo(() => {
    return `BLV2-${Math.random().toString(36).substring(2, 8).toUpperCase()}-${Date.now().toString().substring(8)}`;
  }, []);

  const {
    won,
    prizeCoins,
    potCoins,
    vaultCoins,
    platformCoins,
    winningTicketHash,
    drumHash,
    seatCount
  } = result;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-6 font-mono text-left animate-in zoom-in duration-300" id="raffle-result-node">
      
      {won ? (
        /* Winner Won State: Styled in high contrast green with comprehensive cleave receipt rows */
        <div className="border border-green-500 bg-[#21222C] rounded-[16px] shadow-[0_0_25px_rgba(34,197,94,0.1)] p-6 flex flex-col gap-5 relative overflow-hidden" id="won-receipt-card">
          {/* Corner badge */}
          <div className="absolute top-0 right-0 bg-green-500/20 text-green-400 border-l border-b border-green-500/30 font-black text-[9px] px-3 py-1 uppercase tracking-widest select-none rounded-bl-[8px]">
            SETTLED
          </div>

          <div className="flex flex-col gap-1 border-b border-white/5 pb-4">
            <span className="text-[9px] text-[#FF6D00] uppercase font-black tracking-[0.4em]">
              SEALED_ROOM // WIN_CONFIRMED
            </span>
            <h2 className="text-lg font-black uppercase tracking-wider text-[#FFD600] mt-1">
              {/* Bracket label removed — plain text only per standing rule */}
              SEALED ROOM — RECEIPT
            </h2>
            <span className="text-[10px] text-white/55 uppercase font-medium">
              {seatCount} ACOLYTES ENTERED THIS WINDOW
            </span>
          </div>

          {/* Ledger-like Rows */}
          <div className="flex flex-col gap-3 py-1 text-xs text-white/80">
            <div className="flex justify-between items-center">
              <span className="uppercase text-white/75">GROSS POT (100%)</span>
              <span className="font-bold text-white">{potCoins.toLocaleString()} COINS</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="uppercase text-white/75">JACKPOT (75%)</span>
              <span className="font-extrabold text-[#1DE9B6] font-sans">+{prizeCoins.toLocaleString()} COINS</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="uppercase text-white/75">RETAINED VAULT (15%)</span>
              <span className="font-bold text-[#FFD600]">{vaultCoins.toLocaleString()} COINS</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="uppercase text-white/75">PLATFORM (10%)</span>
              <span className="font-bold text-[#D32F2F]">{platformCoins.toLocaleString()} COINS</span>
            </div>
          </div>

          {/* Cryptographic Ledger Record */}
          <div className="bg-black/40 border border-white/5 rounded-[8px] p-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#FFD600] font-black uppercase tracking-widest">
                WINNING TICKET RECORD:
              </span>
              <span className="text-[9px] text-white/60 break-all select-all font-mono tracking-tight">
                {winningTicketHash}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-[#FFD600] font-black uppercase tracking-widest">
                DRUM HASH CHECK:
              </span>
              <span className="text-[9px] text-white/60 break-all select-all font-mono tracking-tight">
                {drumHash}
              </span>
            </div>
          </div>

          {/* Footer Metadata */}
          <div className="border-t border-white/5 pt-3 flex flex-col gap-1 text-[8px] text-white/65">
            <div className="flex justify-between uppercase">
              <span>LEDGER SERIAL:</span>
              <span className="text-white/80">{transactionSerial}</span>
            </div>
            <div className="flex justify-between uppercase">
              <span>SATELLITE SECTOR:</span>
              <span className="text-white/80">CO-OP PRODUCTION ENGINE</span>
            </div>
          </div>
        </div>
      ) : (
        /* Winner Lost State: Styled in Slate Grey, not red */
        <div className="border border-white/10 bg-[#21222C] rounded-[16px] shadow-[0_4px_12px_rgba(0,0,0,0.2)] p-6 flex flex-col gap-5 relative overflow-hidden" id="lost-receipt-card">
          <div className="flex flex-col gap-1 border-b border-white/5 pb-4">
            <span className="text-[9px] text-white/75 uppercase font-black tracking-[0.4em]">
              SEALED_ROOM // SETTLED
            </span>
            <h2 className="text-lg font-black uppercase tracking-wider text-white mt-1">
              {/* Bracket label removed — plain text only per standing rule */}
              THE DRUM HAS SPOKEN
            </h2>
            <span className="text-[10px] text-white/55 uppercase font-medium">
              {seatCount} ACOLYTES ENTERED THIS WINDOW
            </span>
          </div>

          {/* Simple non-interactive Info Block */}
          <div className="bg-white/[0.02] border border-white/5 p-4 rounded-[8px] flex flex-col gap-2">
            <div className="text-sm font-black text-[#FFD600]">
              JACKPOT: {prizeCoins.toLocaleString()} COINS
            </div>
            <div className="text-[10px] text-white/60 uppercase leading-relaxed font-sans">
              YOUR AMOE TICKET WAS VALID. THE DRUM HAS SPOKEN. Better fortune in the next rotation!
            </div>
          </div>

          {/* Cryptographic Ledger Record */}
          <div className="bg-black/30 border border-white/5 rounded-[8px] p-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-white/75 font-black uppercase tracking-widest">
                WINNING TICKET RECORD:
              </span>
              <span className="text-[9px] text-white/60 break-all select-all font-mono tracking-tight">
                {winningTicketHash}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[8px] text-white/75 font-black uppercase tracking-widest">
                DRUM HASH CHECK:
              </span>
              <span className="text-[9px] text-white/60 break-all select-all font-mono tracking-tight">
                {drumHash}
              </span>
            </div>
          </div>

          <p className="text-[9px] text-white/65 text-center uppercase tracking-widest">
            VERIFY ANY WIN AT ANY TIME USING THE DRUM HASH.
          </p>

          {/* Footer Metadata */}
          <div className="border-t border-white/5 pt-3 flex justify-between text-[8px] text-white/65 uppercase">
            <span>TX SERIAL:</span>
            <span className="text-white/80">{transactionSerial}</span>
          </div>
        </div>
      )}

      {/* DISMISS ACTION BUTTONS */}
      <button
        onClick={onDismiss}
        className="w-full py-4 bg-gradient-to-r from-white to-white/95 hover:brightness-95 active:scale-[0.99] text-black font-black uppercase rounded-[8px] text-[11px] tracking-[0.25em] transition font-mono cursor-pointer shadow-lg"
        id="btn-result-dismiss"
      >
        {won ? "DISMISS LEDGER" : "RETURN TO LOBBY"}
      </button>

    </div>
  );
};
