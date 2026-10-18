import React from 'react';
import { RaffleData, PHYSICS } from './constants';

interface DrumMonitorProps {
  raffle: RaffleData;
  currentTime: number;
}

/**
 * DRUM_MONITOR - THE PRIMITIVE
 * High-velocity data display for tactical staking.
 * Line-Item Format: Price, Jackpot, Drum, Members, Owned, and Odds in structured rows.
 */
export const DrumMonitor: React.FC<DrumMonitorProps> = ({ raffle, currentTime }) => {
  const formatCountdown = (expiry: number) => {
    if (expiry === 0) return 'N/A';
    const diff = expiry - currentTime;
    if (diff <= 0) return '000:00:00';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${h.toString().padStart(3, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const jackpot = Math.floor(raffle.pool * PHYSICS.JACKPOT);
  // Real ticket count (pool/price was wrong whenever the seed stake differed from the price)
  const totalTickets = Math.max(raffle.tickets || 0, raffle.owned, 1);
  const odds = raffle.owned > 0 
    ? ((raffle.owned / totalTickets) * 100).toFixed(2) + '%' 
    : '0.00%';

  const drumDisplay = raffle.type === 'CAPPED' 
    ? `${raffle.tickets}/100` 
    : formatCountdown(raffle.expiry);

  return (
    <div className="flex flex-col divide-y divide-white/5 border-y border-white/10 bg-black/40 font-mono">
      <div className="flex justify-between items-center px-4 py-3">
        <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Price</span>
        <span className="text-sm font-black text-white">{raffle.price}</span>
      </div>
      <div className="flex justify-between items-center px-4 py-3">
        <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Jackpot</span>
        <span className="text-sm font-black text-[#FFF200]">{jackpot.toLocaleString()}</span>
      </div>
      <div className="flex justify-between items-center px-4 py-3">
        <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Drum</span>
        <span className={`text-sm font-black ${raffle.expiry - currentTime < 3600000 && raffle.type !== 'CAPPED' ? 'text-[#D32F2F] animate-pulse' : 'text-white'}`}>
          {drumDisplay}
        </span>
      </div>
      {raffle.type === 'CAPPED' && (
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Remaining</span>
          <span className="text-sm font-black text-[#FF5E00]">{Math.max(0, 100 - (raffle.tickets || 0))}</span>
        </div>
      )}
      <div className="flex justify-between items-center px-4 py-3">
        <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Members</span>
        <span className="text-sm font-black text-white">{raffle.members}</span>
      </div>
      <div className="flex justify-between items-center px-4 py-3">
        <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Owned</span>
        <span className="text-sm font-black text-[#FFD600]">{raffle.owned}</span>
      </div>
      <div className="flex justify-between items-center px-4 py-3">
        <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Odds</span>
        <span className="text-sm font-black text-[#FF5E00]">{odds}</span>
      </div>
    </div>
  );
};
