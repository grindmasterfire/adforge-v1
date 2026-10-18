import React, { useState } from 'react';
import { AcolyteTransaction } from '../../types';
import { printRaffleTickets, printFinancialStatement, TYPE_LABELS } from './printForensics';

interface RaffleTicket {
  id: string;
  drumId: string;
  event: string;
}

interface ForensicReceiptsProps {
  transactions: AcolyteTransaction[];
  raffleTickets: RaffleTicket[];
  permanentHash: string;
}

/**
 * FORENSIC_RECEIPTS - THE DUAL-HASH AUDIT NODE
 * Solder: Triple Hash Law (DRUM_ID | TICKET_SERIAL | @ALIAS).
 * Design: Toggleable Slate Grey glass, 12px rounding, Fire Palette.
 */
const formatTimestamp = (ts: any): string => {
  if (!ts) return "";
  try {
    let date: Date;
    if (typeof ts.toDate === 'function') {
      date = ts.toDate();
    } else if (ts instanceof Date) {
      date = ts;
    } else if (ts.seconds) {
      date = new Date(ts.seconds * 1000);
    } else {
      date = new Date(ts);
    }

    if (isNaN(date.getTime())) return "";

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const m = months[date.getMonth()];
    const d = String(date.getDate()).padStart(2, '0');
    const y = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');

    return `${m} ${d}, ${y} ${hh}:${mm}`;
  } catch {
    return "";
  }
};

const ForensicReceipts: React.FC<ForensicReceiptsProps> = ({
  transactions,
  raffleTickets,
  permanentHash
}) => {
  const [activeTab, setActiveTab] = useState<'FINANCIAL' | 'RAFFLE'>('FINANCIAL');

  const handlePrint = () => {
    if (activeTab === 'RAFFLE') {
      printRaffleTickets(raffleTickets, permanentHash);
    } else {
      printFinancialStatement(transactions);
    }
  };

  return (
    <div className="flex flex-col gap-6 font-mono animate-in fade-in duration-500">
      {/* TOGGLE NAVIGATION */}
      <div className="flex border-b border-white/5 bg-black/20 rounded-t-[12px] overflow-hidden">
        <button 
          onClick={() => setActiveTab('FINANCIAL')}
          className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.4em] transition-all truncate px-2 ${
            activeTab === 'FINANCIAL' ? 'bg-[#21222C] text-white' : 'text-white/65 hover:text-white'
          }`}
        >
          FINANCIAL HISTORY
        </button>
        <button 
          onClick={() => setActiveTab('RAFFLE')}
          className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.4em] transition-all truncate px-2 ${
            activeTab === 'RAFFLE' ? 'bg-[#21222C] text-white' : 'text-white/65 hover:text-white'
          }`}
        >
          RAFFLE WALLET
        </button>
      </div>

      {/* VIEWPORT AREA */}
      <div className="bg-[#21222C]/70 backdrop-blur-md border border-white/5 rounded-b-[12px] p-6 shadow-2xl min-h-0">
        <div className="flex justify-between items-center mb-6 px-2">
          <h4 className="text-[11px] text-white/80 uppercase tracking-[0.4em] font-black italic">
            {activeTab === 'FINANCIAL' ? 'Transaction History' : 'Raffle Wallet'}
          </h4>
          <button 
            onClick={handlePrint} 
            className="bg-[#FFD600] text-black text-[9px] font-black px-6 py-2 uppercase rounded-[6px] hover:bg-white transition-all shadow-lg active:scale-95"
          >
            PRINT {activeTab}
          </button>
        </div>

        <div className="flex flex-col gap-3 overflow-y-auto max-h-[500px] custom-scrollbar pr-2">
          {activeTab === 'FINANCIAL' ? (
            transactions.length > 0 ? (
              transactions.map((t, idx) => (
                <div key={idx} className="bg-black/40 p-4 border-l-4 border-[#FFD600] flex justify-between items-center text-[11px] rounded-r-[8px] hover:bg-black/60 transition-colors">
                  <div className="flex flex-col">
                    <span className="font-black uppercase tracking-widest text-white/90">{TYPE_LABELS[t.type] ?? t.type}</span>
                    <span className="text-[9px] text-[#FF6D00] font-mono mt-1 opacity-60">
                      {t.id.slice(0, 12).toUpperCase()}
                    </span>
                    {formatTimestamp(t.timestamp) && (
                      <span className="text-[8px] text-white/75 font-mono mt-0.5 uppercase">
                        {formatTimestamp(t.timestamp)}
                      </span>
                    )}
                  </div>
                  <div className="text-right flex flex-col">
                    <span className={`font-black text-sm ${t.delta >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {t.delta >= 0 ? '+' : ''}{t.delta.toLocaleString()}
                    </span>
                    <span className="text-[7px] text-white/60 uppercase">
                      {/* Unsettled escrow waits on the sponsor; PENDING is a raffle win in its 24h hold */}
                      {t.settled === false && t.ledger_impact === 'ESCROW' ? 'COINS · IN ESCROW'
                        : t.settled === false && t.ledger_impact === 'PENDING' ? 'COINS · HELD 24H'
                        : (t as any).voided ? 'COINS · CLAWED BACK' : 'COINS'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-20 text-center opacity-10 text-[10px] font-black uppercase tracking-[1em]">NO_RECEIPTS_FOUND</div>
            )
          ) : (
            raffleTickets.length > 0 ? (
              raffleTickets.map((ticket, idx) => (
                <div key={idx} className="bg-black/40 p-5 border-l-4 border-[#FF5E00] flex flex-col gap-2 rounded-r-[8px] hover:bg-black/60 transition-colors">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap gap-2 items-center">
                      {/* PRIMARY LINE: DRUM_ID | TICKET_SERIAL */}
                      <span className="text-[11px] text-[#FFD600] font-black font-mono tracking-tighter">
                        {ticket.drumId}
                      </span>
                      <span className="text-white/60 font-mono">|</span>
                      <span className="text-[11px] text-[#FF6D00] font-black font-mono tracking-tighter">
                        {ticket.id}
                      </span>
                    </div>
                    {/* SECONDARY LINE: EVENT | OWNER */}
                    <div className="flex justify-between items-center border-t border-white/5 pt-2">
                      <span className="text-[9px] text-white/75 uppercase font-black tracking-widest">
                        EVENT: {ticket.event} | OWNER: {permanentHash}
                      </span>
                      <span className="text-[7px] text-white/10 uppercase font-bold italic font-mono">
                        TRIPLE_HASH_LAW_ENFORCED
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-20 text-center opacity-10 text-[10px] font-black uppercase tracking-[1em]">WALLET_EMPTY</div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default ForensicReceipts;