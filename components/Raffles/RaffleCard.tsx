/**
 * @file RaffleCard.tsx
 * @description THE CHASSIS - Individual drum module for high-velocity tactical staking with real-time probability sniping.
 * Displays details of active and capping raffle drums, allows user ticket purchases with real-time feedback,
 * and renders details with tiered branding elements.
 */

import React, { useState } from 'react';
import { RaffleData, TIER_CONFIG } from './constants';
import { DrumMonitor } from './DrumMonitor';
import { useBrain } from '../../logic/brainfile';

interface RaffleCardProps {
  raffle: RaffleData;
  currentTime: number;
  onJoin: (id: string, qty: number) => void;
  isCompleted?: boolean;
}

/**
 * RaffleCard component - A modern, high-contrast module showcasing details of a single raffle drum.
 * Features:
 * - Dynamic countdown/timer or capping indicator
 * - Real-time "sniping" simulation where the ODDS column immediately updates based on target ticket quantity
 * - Simplified, elegant layout without excessive footer weight or metadata noise
 */
export const RaffleCard: React.FC<RaffleCardProps> = ({ raffle, currentTime, onJoin, isCompleted = false }) => {
  const { acolyte } = useBrain();

  // Quantity of tickets user is planning to buy (defaults to blank/empty string for direct keyboard editing)
  const [qty, setQty] = useState<string>('');
  
  // joinRaffle sells at most 100 tickets per purchase; capped drums also stop at 100 total
  const maxQty = raffle.type === 'CAPPED' ? Math.min(100, 100 - (raffle.tickets || 0)) : 100;
  
  // Quantity parsed to number for numerical computations and calculations
  const qtyNum = parseInt(qty) || 0;

  // Choose correct theme and styling based on the raffle tier.
  // Two-step lookup: we try checking mirror_type first (for Clans alliance drums) 
  // before falling back to type (for Crews/public drums), and finally the DAILY default tier.
  const mirrorType = (raffle as any).mirror_type;
  const tier = TIER_CONFIG[mirrorType] || TIER_CONFIG[raffle.type] || TIER_CONFIG.DAILY;

  return (
    <div className={`radiance-card bg-[#16161E]/90 border-2 ${tier.border} p-6 rounded-[12px] flex flex-col gap-6 shadow-2xl transition-all relative group ${isCompleted ? 'grayscale opacity-50 cursor-not-allowed select-none' : 'hover:scale-[1.01]'}`}>
      
      {/* Header Area - Shows Tier and Title */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col">
          <span className={`text-[8px] font-black uppercase tracking-[0.4em] ${tier.text}`}>
            {tier.label}
          </span>
          <h3 className="text-lg font-black text-white uppercase tracking-tighter mt-1 flex items-center gap-2">
            {raffle.name}
            {isCompleted && (
              <span className="bg-red-600/80 border border-red-500 text-white font-mono text-[8px] font-black tracking-widest px-1.5 py-0.5 rounded uppercase">
                TERMINATED
              </span>
            )}
          </h3>
        </div>
      </div>

      {/* THE PRIMITIVE MONITOR */}
      {/* Live odds sniping: pass adjusted owned AND pool so DrumMonitor's ODDS column reflects the pending purchase accurately, single source of truth for probability */}
      <DrumMonitor 
        raffle={{
          ...raffle,
          owned: raffle.owned + qtyNum,
          tickets: (raffle.tickets || 0) + qtyNum,
          pool: raffle.pool + (qtyNum * raffle.price)
        }} 
        currentTime={currentTime} 
      />

      {/* Inputs and CTA Area */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-4">
          {/* Ticket Quantity Picker */}
          <div className="flex flex-col gap-1 w-24">
            <span className="text-[7px] text-white/65 uppercase font-black">QUANTITY</span>
            <input 
              type="text" 
              inputMode="numeric"
              pattern="[0-9]*"
              value={qty} 
              placeholder=""
              disabled={isCompleted}
              onChange={(e) => {
                /* Strip non-numeric characters, allow empty string, do not force fallback to 1 */
                const val = e.target.value.replace(/[^0-9]/g, '');
                const num = parseInt(val) || 0;
                if (num > maxQty) {
                  setQty(maxQty.toString());
                } else {
                  setQty(val);
                }
              }}
              className="w-full bg-black border border-white/10 p-3 rounded-[8px] text-center font-black text-[#FFD700] outline-none focus:border-[#FF5E00] shadow-inner font-mono text-sm disabled:text-white/60 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
          
          {/* Join Drum CTA - sized down to balance layout proportions */}
          <button 
            onClick={() => !isCompleted && onJoin(raffle.id, qtyNum || 1)}
            disabled={isCompleted}
            className={`flex-1 font-black uppercase text-[9px] tracking-[0.3em] rounded-[8px] transition-all border-b-4 mt-auto py-3 ${
              isCompleted 
                ? 'bg-neutral-800 text-neutral-500 border-neutral-900 cursor-not-allowed' 
                : 'bg-[#FF5E00] hover:bg-orange-600 text-white shadow-xl active:scale-95 border-b-4 border-orange-900'
            }`}
          >
            {isCompleted ? 'COMPLETED' : 'JOIN DRUM'}
          </button>
        </div>

        {qtyNum > 0 && (
          <div 
            className="text-[10px] font-mono uppercase tracking-wider text-right"
            style={{ color: qtyNum * raffle.price > (acolyte?.wallet_balance || 0) ? '#D32F2F' : '#FAFAFA' }}
          >
            {qtyNum} tickets × {raffle.price.toLocaleString()} coins = {(qtyNum * raffle.price).toLocaleString()} coins
          </div>
        )}
      </div>
    </div>
  );
};
