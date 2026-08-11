import React from 'react';
import { InboxItem } from '../../types';
import { printWinnerPlaque } from './printWinner';

interface InboxReceiptsProps {
  inboxItems: InboxItem[];
  markInboxRead: (id: string) => Promise<void>;
  permanentHash: string;
}

/**
 * formatDateHelper: Safely translates both numeric epoch ms and 
 * Firestore Server Timestamps into localized readable date-times.
 */
const formatDateHelper = (timestamp: any): string => {
  if (!timestamp) return 'UNKNOWN';
  if (typeof timestamp === 'number') {
    return new Date(timestamp).toLocaleString();
  }
  if (typeof timestamp.toMillis === 'function') {
    return new Date(timestamp.toMillis()).toLocaleString();
  }
  if (timestamp instanceof Date) {
    return timestamp.toLocaleString();
  }
  if (timestamp.seconds) {
    return new Date(timestamp.seconds * 1000).toLocaleString();
  }
  return 'UNKNOWN';
};

/**
 * INBOX_RECEIPTS_COMP - SOVEREIGN WINNER INBOX
 * Displays secure, verified winner receipts written by fire-and-forget Cloud Functions.
 * Aesthetics: Neo-Industrial Bento theme using deep pitch blacks, pristine whites,
 * Slate Grey card boundaries, and AdForge Gold spotlights.
 */
export const InboxReceipts: React.FC<InboxReceiptsProps> = ({
  inboxItems = [],
  markInboxRead,
  permanentHash
}) => {
  // Helper to convert milliseconds to human-readable duration (e.g., "2h 30m" or "45m")
  const formatDuration = (ms: number): string => {
    const minutes = Math.floor(ms / 60000);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <div className="flex flex-col gap-6 font-mono animate-in fade-in duration-500" id="inbox-receipts-viewport">
      {/* SECTION HEADER */}
      <div className="flex justify-between items-center px-2">
        <h4 className="text-[11px] text-white/50 uppercase tracking-[0.4em] font-black italic">
          Winning Jackpot Receipts
        </h4>
        <span className="text-[9px] text-[#FFD600] border border-[#FFD600]/20 bg-[#FFD600]/5 px-3 py-1 uppercase rounded font-black">
          {inboxItems.filter(item => !item.read).length} UNREAD
        </span>
      </div>

      {/* VIEWPORT CONTROLLER */}
      <div className="bg-[#21222C]/70 backdrop-blur-md border border-white/5 rounded-[12px] p-6 shadow-2xl min-h-[300px]">
        {inboxItems.length > 0 ? (
          <div className="flex flex-col gap-4 overflow-y-auto max-h-[500px] custom-scrollbar pr-2">
            {inboxItems.map((item) => {
              // Ensure Math.floor on all coin values to abide by coin physics
              const floorWon = Math.floor(item.amount_won || 0);
              const floorPrice = Math.floor(item.price || 0);
              const floorPot = Math.floor(item.pot_coins || 0);

              // Forensic truncation of draw hashes
              const truncatedHash = item.drum_hash
                ? `${item.drum_hash.slice(0, 16)}...`
                : 'VERIFICATION_PENDING';

              return (
                <div
                  key={item.id}
                  onClick={() => !item.read && markInboxRead(item.id)}
                  className={`bg-black/40 p-5 border-l-4 transition-all duration-300 rounded-r-[8px] flex flex-col gap-3 relative overflow-hidden cursor-pointer ${
                    item.read
                      ? 'border-white/15 opacity-60 hover:bg-black/50'
                      : 'border-[#FFD600] hover:bg-black/60 shadow-[0_4px_20px_rgba(255,214,0,0.15)] ring-1 ring-[#FFD600]/10'
                  }`}
                  id={`receipt-card-${item.id}`}
                >
                  {/* UNREAD RADAR DOT */}
                  {!item.read && (
                    <span className="absolute top-4 right-4 h-2.5 w-2.5 rounded-full bg-[#FFD600] animate-pulse" />
                  )}

                  {/* FIRST LINE: DRUM_NAME & COIN_WIN */}
                  <div className="flex justify-between items-start">
                    <div className="flex flex-col">
                      <span className="text-sm font-black text-white uppercase tracking-wider">
                        {item.name || 'UNKNOWN DRUM'}
                      </span>
                      <span className="text-[10px] text-[#FF6D00] mt-1 font-black">
                        TICKET VALUE: {floorPrice} COINS
                      </span>
                    </div>

                    <div className="text-right flex flex-col">
                      <span className="text-lg font-black text-[#FFD600] tracking-tight">
                        +{floorWon.toLocaleString()}
                      </span>
                      <span className="text-[8px] text-white/30 uppercase font-black">COINS WON</span>
                    </div>
                  </div>

                  {/* SECOND LINE: FORENSIC MATRIX */}
                  <div className="grid grid-cols-2 gap-2 border-t border-white/5 pt-3 text-[10px]"> {/* Mobile-only layout optimization: strict 2-column layout without responsive breakpoints */}
                    <div className="flex flex-col">
                      <span className="text-white/30 uppercase text-[8px]">WINNING TICKET</span>
                      <span className="text-white/90 font-black mt-0.5">{item.serial || 'N/A'}</span>
                    </div>

                    <div className="flex flex-col">
                      <span className="text-white/30 uppercase text-[8px]">TOTAL POT</span>
                      <span className="text-white/95 font-semibold mt-0.5">{floorPot.toLocaleString()} COINS</span>
                    </div>

                    <div className="flex flex-col col-span-2"> {/* Breakpoint removed — mobile-only at 375px, no responsive variants */}
                      <span className="text-white/30 uppercase text-[8px]">FORENSIC PROOF</span>
                      <span className="text-[#FF6D00] font-bold mt-0.5 text-[9px] truncate" title={item.drum_hash}>
                        {truncatedHash}
                      </span>
                    </div>

                    {/* FORENSIC DATASET FIELDS — Rendered only if computed fields exist on receipt. These fields populate during raffle close from raffleForensics computation. */}
                    {item.total_tickets !== undefined && (
                      <div className="flex flex-col">
                        <span className="text-white/30 uppercase text-[8px]">TOTAL TICKETS</span>
                        <span className="text-white/90 font-black mt-0.5">{item.total_tickets}</span>
                      </div>
                    )}

                    {item.unique_participants !== undefined && (
                      <div className="flex flex-col">
                        <span className="text-white/30 uppercase text-[8px]">PARTICIPANTS</span>
                        <span className="text-white/90 font-black mt-0.5">{item.unique_participants}</span>
                      </div>
                    )}

                    {item.winner_odds !== undefined && (
                      <div className="flex flex-col col-span-2">
                        <span className="text-white/30 uppercase text-[8px]">YOUR ODDS</span>
                        <span className="text-[#FFD600] font-bold mt-0.5 text-[9px]">
                          {(item.winner_odds * 100).toFixed(2)}% {/* Convert decimal odds to percentage display */}
                        </span>
                      </div>
                    )}

                    {/* YOUR TICKETS — Count of tickets owned by winner in this raffle. Populated from raffleForensics computation. */}
                    {item.winner_ticket_count !== undefined && (
                      <div className="flex flex-col">
                        <span className="text-white/30 uppercase text-[8px]">YOUR TICKETS</span>
                        <span className="text-white/90 font-black mt-0.5">{item.winner_ticket_count}</span>
                      </div>
                    )}

                    {/* DRUM DURATION — Total time raffle was active, from creation to close. Formatted to human-readable (h/m). */}
                    {item.drum_duration_ms !== undefined && (
                      <div className="flex flex-col">
                        <span className="text-white/30 uppercase text-[8px]">DURATION</span>
                        <span className="text-white/90 font-black mt-0.5">{formatDuration(item.drum_duration_ms)}</span>
                      </div>
                    )}

                    {/* FILL RATE — Percentage of ticket cap reached at close time. Conditional: only renders if cap was set. */}
                    {item.fill_rate !== undefined && item.cap !== null && (
                      <div className="flex flex-col col-span-2">
                        <span className="text-white/30 uppercase text-[8px]">FILL RATE</span>
                        <span className="text-white/90 font-black mt-0.5 text-[9px]">
                          {(item.fill_rate * 100).toFixed(0)}% of {item.cap?.toLocaleString()} cap
                        </span>
                      </div>
                    )}
                  </div>

                  {/* THIRD LINE: TIMESTAMP & PRINT BUTTON */}
                  <div className="flex justify-between items-center border-t border-white/5 pt-2 text-[9px]">
                    <span className="text-white/40">
                      {formatDateHelper(item.created_at)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setTimeout(() => printWinnerPlaque(item, permanentHash), 100);
                      }}
                      className="bg-[#FFD600] text-black text-[8px] font-black px-3 py-1.5 uppercase rounded hover:bg-white transition-all active:scale-95"
                    >
                      Print Plaque
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* TRADITIONAL CANON EMPTY STATE */
          <div className="flex flex-col items-center justify-center py-20 text-center text-white/30" id="inbox-receipts-empty">
            <span className="text-xl mb-4 font-black">∅</span>
            <p className="text-[10px] tracking-[0.5em] font-black uppercase text-white/20">
              [ NO RECEIPTS — ENTER A DRUM ]
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InboxReceipts;
