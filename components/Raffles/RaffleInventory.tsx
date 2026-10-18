import React, { useState } from 'react';
import { TicketData, RaffleData } from './constants';

interface RaffleInventoryProps {
  tickets: TicketData[];
  history: RaffleData[];
  raffles: RaffleData[];
  onTicketClick?: (drumId: string) => void;
}

/**
 * RAFFLE_INVENTORY - THE VAULT
 * Forensic record-keeping and dopamine winners feed.
 */
export const RaffleInventory: React.FC<RaffleInventoryProps> = ({ tickets, history, raffles, onTicketClick }) => {
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'HISTORY'>('ACTIVE');

  // One ticker entry per drum held (not one per ticket)
  const heldDrums: TicketData[] = Array.from(new Map<string, TicketData>(tickets.map(t => [t.drumId, t])).values());
  const activeJackpots = heldDrums
    .map(t => {
      const raffle = raffles.find(r => r.id === t.drumId);
      if (!raffle) return null;
      const jackpot = Math.floor(raffle.pool * 0.75);
      const totalTickets = Math.max(raffle.tickets || 0, raffle.owned, 1);
      const odds = raffle.owned > 0 ? ((raffle.owned / totalTickets) * 100).toFixed(2) : '0.00';
      return { drum: t.drumName, jackpot, odds };
    })
    .filter((x): x is { drum: string; jackpot: number; odds: string } => x !== null);

  const handlePrint = () => {
    window.print();
  };

  const [copied, setCopied] = useState('');
  // Confirms the copy only when the clipboard actually accepted it
  const copyToClipboard = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(text);
      setTimeout(() => setCopied(''), 1500);
    }).catch(() => setCopied(''));
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-500 pb-32">
      {/* PERSONAL JACKPOT TICKER: live jackpot growth on drums the acolyte currently holds tickets in */}
      {activeJackpots.length > 0 && (
        <div className="bg-black border-y border-[#FFD700]/20 h-10 flex items-center overflow-hidden">
          <div className="whitespace-nowrap animate-marquee flex gap-10">
            {activeJackpots.map((j, i) => (
              <span key={i} className="text-[#FFF200] font-mono font-black text-[10px] uppercase tracking-widest">
                YOUR STAKE IN {j.drum}: JACKPOT NOW {j.jackpot.toLocaleString()} COINS · ODDS {j.odds}%
              </span>
            ))}
            {activeJackpots.map((j, i) => (
              <span key={i + 'repeat'} className="text-[#FFF200] font-mono font-black text-[10px] uppercase tracking-widest">
                YOUR STAKE IN {j.drum}: JACKPOT NOW {j.jackpot.toLocaleString()} COINS · ODDS {j.odds}%
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveTab('ACTIVE')}
            className={`px-6 py-3 rounded-[8px] text-[10px] font-black uppercase tracking-widest transition-all border ${activeTab === 'ACTIVE' ? 'bg-white text-black border-white' : 'bg-black/40 border-white/5 text-white/75'}`}
          >
            ACTIVE STAKES
          </button>
          <button 
            onClick={() => setActiveTab('HISTORY')}
            className={`px-6 py-3 rounded-[8px] text-[10px] font-black uppercase tracking-widest transition-all border ${activeTab === 'HISTORY' ? 'bg-white text-black border-white' : 'bg-black/40 border-white/5 text-white/75'}`}
          >
            HISTORY
          </button>
        </div>
        <button 
          onClick={handlePrint}
          className="bg-white/5 border border-white/20 text-white/60 px-4 py-2 rounded-[8px] text-[9px] font-black uppercase hover:bg-white hover:text-black transition-all"
        >
          PRINT OFFICIAL HISTORY
        </button>
      </div>

      <div className="print-only hidden">
        <div className="bg-white text-black p-10 font-mono">
          <h1 className="text-3xl font-black mb-8 border-b-4 border-black pb-4 uppercase">ADFORGE RAFFLE AUDIT</h1>
          <table className="w-full text-left text-[10px]">
            <thead>
              <tr className="border-b-2 border-black">
                <th className="py-2">DRUM NAME</th>
                <th>FORENSIC PROOF</th>
                <th>RESULT</th>
              </tr>
            </thead>
            <tbody>
              {history.map(h => (
                <tr key={h.id} className="border-b border-black/10">
                  <td className="py-2">{h.name}</td>
                  <td className="font-mono">{h.winnerHash}</td>
                  <td className="font-black">DRUM CALLED</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="no-print">
        {activeTab === 'ACTIVE' ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-3 px-6 py-3 text-[9px] font-black text-white/60 uppercase tracking-widest border-b border-white/5">
              <span>DRUM NAME</span>
              <span>TICKET SERIAL</span>
              <span className="text-right">PURCHASED</span>
            </div>
            {tickets.map(t => (
              <div 
                key={t.id} 
                onClick={() => onTicketClick?.(t.drumId)}
                className="grid grid-cols-3 px-6 py-4 bg-[#16161E]/40 border border-white/5 rounded-[8px] text-[10px] font-mono items-center cursor-pointer hover:border-[#FFD700]/40 transition-all active:scale-[0.99]"
              >
                <span className="text-white font-black">{t.drumName}</span>
                <span className="text-[#FFD700]">{t.serial || t.id}</span>
                <span className="text-right text-white/60">{new Date(t.timestamp).toLocaleTimeString()}</span>
              </div>
            ))}
            {tickets.length === 0 && (
               <div className="py-32 text-center opacity-10 text-[12px] font-black uppercase tracking-[1em] italic font-mono">
                 NO ACTIVE STAKES
               </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {history.map(h => {
              const closedDate = new Date(h.expiry);
              return (
                <div key={h.id} className="bg-black/60 border border-white/5 p-6 rounded-[12px] flex flex-col gap-4">
                  <div className="flex justify-between items-start border-b border-white/5 pb-3">
                    <span className="text-sm font-black text-white uppercase">{h.name}</span>
                    <div className="flex flex-col items-end">
                      <span className="text-[9px] text-white/75 font-mono">{closedDate.toLocaleDateString()}</span>
                      <span className="text-[9px] text-white/75 font-mono">{closedDate.toLocaleTimeString()}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[7px] text-white/60 uppercase font-black">FORENSIC PROOF — WINNING TICKET</span>
                    <div 
                      onClick={() => copyToClipboard(h.winnerHash || '')}
                      className="bg-black border border-[#D32F2F]/30 p-4 rounded-[8px] font-mono text-[11px] text-[#FFF200] cursor-pointer hover:border-[#FFF200] transition-all"
                    >
                      {copied && copied === h.winnerHash ? 'COPIED' : (h.winnerHash || 'NULL')}
                    </div>
                    {h.drumHash && (
                      <div 
                        onClick={() => copyToClipboard(h.drumHash || '')}
                        className="mt-2 flex flex-col gap-1 cursor-pointer group"
                      >
                        <span className="text-[7px] text-white/60 uppercase font-black">POOL INTEGRITY HASH</span>
                        <div className="bg-black/40 border border-white/5 p-2 rounded-[6px] font-mono text-[8px] text-white/65 truncate group-hover:text-white/80 group-hover:border-white/20 transition-all">
                          {copied && copied === h.drumHash ? 'COPIED' : h.drumHash}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
        }
      `}</style>
    </div>
  );
};
