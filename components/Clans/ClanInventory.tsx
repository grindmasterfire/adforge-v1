import React from 'react';
import { generateTicketHash } from './constants';

interface AllianceTicket {
  drumName: string;
  ticketId: string;
  status: 'ACTIVE' | 'CALLED' | 'WIN' | 'LOSS';
}

/**
 * ClanInventory Component
 * 
 * Displays the current logged-in user's active/historic raffle stakes (tickets).
 * Currently displays local mock data pending integration with the user-bound stakes collection.
 * 
 * Future Integration:
 * This component will subscribe to a Firestore live listener watching the 'clan_stakes'
 * collection where ownerId equals the current logged-in user's UID.
 */
export const ClanInventory: React.FC = () => {
  // Mock Active Alliance Stakes - Placeholder array used for structural rendering of the user's active tickets.
  const activeStakes: AllianceTicket[] = [
    { drumName: 'Commoner Alliance Drum', ticketId: generateTicketHash(), status: 'ACTIVE' },
    { drumName: 'Royalty Alliance Drum', ticketId: generateTicketHash(), status: 'ACTIVE' },
    { drumName: 'Daily Dawn Mirror', ticketId: generateTicketHash(), status: 'ACTIVE' },
  ];

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-500 font-mono pb-20">
      {/* 
        Header row layout optimized for 375px:
        Changing from side-by-side flex row (which causes line wraps/clipping on small viewports)
        to vertical stacking (flex flex-col gap-1) ensuring clean left alignment.
      */}
      <div className="flex flex-col gap-1 px-2 border-b border-white/5 pb-4">
        <h4 className="text-[11px] font-black text-[#FFD600] uppercase tracking-[0.5em] italic">Personal Alliance Inventory</h4>
        <span className="text-[8px] text-white/20 uppercase font-black">Secure Storage: Online</span>
      </div>

      <div className="flex flex-col border border-white/5 rounded-[12px] overflow-hidden bg-[#16161E]/40 shadow-2xl">
        <div className="grid grid-cols-3 bg-black/40 p-5 text-[9px] font-black text-white/30 uppercase tracking-widest border-b border-white/10">
          <span>Drum</span>
          <span className="text-center">Hash</span>
          <span className="text-right">Status</span>
        </div>
        
        <div className="flex flex-col divide-y divide-white/5">
          {activeStakes.map((ticket, idx) => (
            <div key={idx} className="grid grid-cols-3 p-5 text-[10px] items-center hover:bg-white/[0.02] transition-colors group">
              <span className="font-black text-white uppercase group-hover:text-[#FF5E00]">{ticket.drumName}</span>
              {/* 
                Visual optimization for 375px:
                At 375px screen width, with outer layout padding, the table width is ~335px.
                Divided into 3 columns, each column has only ~111px of width.
                A full 18+ character ticket hash will break the layout or overflow.
                Truncating the hash to its first 8 characters keeps columns aligned and perfectly formatted.
              */}
              <span className="text-center font-bold text-[#FFD600]">
                {ticket.ticketId.length > 8 ? `${ticket.ticketId.slice(0, 8)}...` : ticket.ticketId}
              </span>
              <span className={`text-right font-black ${ticket.status === 'ACTIVE' ? 'text-green-500 animate-pulse' : 'text-white/40'}`}>
                {ticket.status}
              </span>
            </div>
          ))}
          {activeStakes.length === 0 && (
            <div className="py-24 text-center opacity-10 uppercase text-[12px] font-black tracking-[1.1em]">
              No active stakes
            </div>
          )}
        </div>
      </div>

      {/* 
        Bottom padding fix: Reduced padding from p-10 to p-5 to maximize horizontal reading space 
        and prevent forced vertical lines on narrow devices.
      */}
      <div className="p-5 bg-black/60 border border-white/10 rounded-[12px] text-center shadow-inner">
        <p className="text-[9px] text-white/20 font-mono uppercase leading-loose tracking-[0.2em] italic max-w-2xl mx-auto">
          "THE ALLIANCE VAULT IS SECURED BY THE PERSISTENCE LAW. TICKET SERIALS ARE ACCOUNT-BOUND AND RETAIN VALIDITY ACROSS UNIT SEVERANCE."
        </p>
      </div>
    </div>
  );
};
