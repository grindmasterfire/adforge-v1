import React, { useState } from 'react';
import { useBrain } from '../../logic/brainfile';
import { MirroredPool } from './constants';

interface ClanRaffleCardProps {
  raffle: MirroredPool;
  viewerWeight: number;
  currentTime: number;
  onJoin: (id: string, qty: number) => Promise<void> | void;
}

/**
 * ClanRaffleCard Component
 * 
 * Custom alliance drum card utilizing the line-item layout of DrumMonitor.
 * Offers standard price, jackpot, active tickets, and personalized staker statistics 
 * in a clear, high-contrast list format.
 * 
 * Gating:
 * - Royalty drums are gated behind a Bannerman rank requirement (viewerWeight >= 50).
 * - Displays a clean locked state if user does not meet the requirement.
 */
export const ClanRaffleCard: React.FC<ClanRaffleCardProps> = ({
  raffle,
  viewerWeight,
  currentTime,
  onJoin
}) => {
  const { acolyte } = useBrain();
  const [qty, setQty] = useState<string>('');
  /* Local isSubmitting state to support active button labels and pending visual statuses */
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  // Server rejection text (insufficient balance, rank, closed drum) shown under the controls
  const [joinError, setJoinError] = useState<string | null>(null);

  // Calculates 75% jackpot payout based on the 75/15/10 cleave architecture
  const jackpot = Math.floor(raffle.pool * 0.75);
  const totalTickets = raffle.pool / raffle.price || 1;
  const odds = raffle.owned > 0 
    ? ((raffle.owned / totalTickets) * 100).toFixed(2) + '%' 
    : '0.00%';

  const formatCountdown = (expiry: number) => {
    if (expiry === 0) return 'N/A';
    const diff = expiry - currentTime;
    if (diff <= 0) return '000:00:00';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${h.toString().padStart(3, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const drumDisplay = raffle.type === 'CAPPED' 
    ? `${raffle.tickets}/100` 
    : formatCountdown(raffle.expiry);

  // Gated check: Royalty drums require Bannerman status (viewerWeight >= 50)
  const isGated = raffle.mirror_type === 'ROYALTY_ALLIANCE_DRUM' && viewerWeight < 50;

  /* Handle join action with support for isSubmitting state */
  const handleStake = async () => {
    if (isGated || isSubmitting) return;
    setIsSubmitting(true);
    setJoinError(null);
    try {
      const finalQty = parseInt(qty) || 1;
      await onJoin(raffle.id, finalQty);
      setQty('');
    } catch (e: any) {
      setJoinError(e?.message || 'Could not join this drum.');
    } finally {
      setTimeout(() => {
        setIsSubmitting(false);
      }, 600);
    }
  };

  const isRoyalty = raffle.mirror_type === 'ROYALTY_ALLIANCE_DRUM';

  return (
    <div className={`bg-[#16161E]/95 border-2 ${
      isRoyalty ? 'border-[#FFD600]' : 'border-[#FF5E00]'
    } p-6 rounded-[12px] flex flex-col gap-6 shadow-2xl relative group`}>
      
      {/* CARD HEADER */}
      <div className="flex justify-between items-start">
        <div>
          {raffle.mirror_type === 'ROYALTY_ALLIANCE_DRUM' && (
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#FFD600] block">
              Royalty Alliance Drum
            </span>
          )}
          {raffle.mirror_type === 'COMMON_ALLIANCE_DRUM' && (
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#FF5E00] block">
              Commoner Alliance Drum
            </span>
          )}
          <h3 className="text-md font-black text-white uppercase tracking-tighter mt-1">{raffle.name}</h3>
        </div>
      </div>

      {/* LINE ITEM STATS (DrumMonitor style) */}
      <div className="flex flex-col divide-y divide-white/5 border-y border-white/10 bg-black/20 font-mono rounded-[8px] overflow-hidden">
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Price</span>
          <span className="text-sm font-black text-white">{raffle.price} COINS</span>
        </div>
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Jackpot</span>
          <span className="text-sm font-black text-[#FFF200]">{jackpot.toLocaleString()} COINS</span>
        </div>
        <div className="flex justify-between items-center px-4 py-3">
          <span className="text-[10px] text-white/75 uppercase font-black tracking-widest">Drum</span>
          <div className="text-right">
            {raffle.type === 'CAPPED' ? (
              <span className="text-sm font-black text-white">
                {raffle.tickets}/100
              </span>
            ) : (
              <span className={`text-sm font-black ${raffle.expiry - currentTime < 3600000 ? 'text-[#D32F2F] animate-pulse' : 'text-white'}`}>
                {formatCountdown(raffle.expiry)}
              </span>
            )}
          </div>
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

      {/* STAKE CONTROLS OR GATED STATE */}
      {isGated ? (
        <div className="p-4 border border-[#D32F2F] bg-black/40 rounded-[8px] text-center">
          <span className="text-[10px] font-black uppercase text-[#D32F2F] tracking-[0.2em] block mb-1">Access Denied</span>
          <p className="text-[11px] text-white/60 font-bold uppercase italic font-mono">
            Rank insufficient — Royalty drums require Bannerman status or above
          </p>
        </div>
      ) : (
        /* STAKE CONTROLS CONTAINER: Layout with flexible gap spacing */
        <div className="flex flex-col gap-3">
          
          {/* CONTROLS ROW: Combines standalone number input and CTA action button side-by-side */}
          <div className="flex flex-row gap-2 items-center">
            
            {/* STANDALONE NUMBER INPUT FIELD WRAPPER: Matches SeederForge.tsx design aesthetics */}
            <div className="relative flex-1 flex items-center">
              <input 
                type="text" 
                inputMode="numeric"
                pattern="[0-9]*"
                value={qty} 
                onClick={(e) => {
                  /* Prevent event bubbling to parent card containers or layout items that might intercept focus */
                  e.stopPropagation();
                }}
                onMouseDown={(e) => {
                  /* Intercept mousedown event propagation to prevent layout components/swipers stealing focus */
                  e.stopPropagation();
                }}
                onPointerDown={(e) => {
                  /* Intercept pointerdown event propagation for pointer-based event tracking devices */
                  e.stopPropagation();
                }}
                onTouchStart={(e) => {
                  /* Intercept touchstart event propagation to ensure seamless mobile tap-to-focus transition */
                  e.stopPropagation();
                }}
                onKeyDown={(e) => {
                  /* Intercept keydown event propagation to prevent keyboard shortcuts on parent grids */
                  e.stopPropagation();
                }}
                onChange={(e) => {
                  /* Strip non-numeric inputs and set the raw string state to support empty/blank display */
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  setQty(val);
                }}
                placeholder=""
                className="bg-black border border-white/10 px-3 py-2 rounded-[8px] text-lg font-black text-white outline-none focus:border-white shadow-inner font-mono placeholder:text-white/60 w-full pr-16 h-10"
              />
            </div>

            {/* JOIN DRUM CTAs: Fixed width to sit perfectly next to the tickets input field */}
            <button
              onClick={handleStake}
              disabled={isSubmitting}
              className={`w-36 h-11 rounded-[8px] font-mono font-black text-xs uppercase tracking-widest border transition-all ${
                isSubmitting
                  ? 'bg-white/10 text-white/75 border-white/10 cursor-not-allowed'
                  : isRoyalty 
                    ? 'bg-[#FFD600] text-black border-[#B8860B] hover:bg-white hover:border-white' 
                    : 'bg-[#FF5E00] text-white border-[#8B4500] hover:bg-orange-600 hover:border-orange-500'
              }`}
            >
              {isSubmitting ? 'JOINING...' : 'JOIN DRUM'}
            </button>
          </div>

          {/* LIVE COST DISPLAY LINE: Rendered dynamically based on current user wallet and input state */}
          {(() => {
            const qtyNum = parseInt(qty) || 0;
            const walletBalance = acolyte?.wallet_balance || 0;
            const totalCost = qtyNum * raffle.price;
            /* Hide display when input is empty or 0 to preserve visual cleanliness */
            if (qtyNum <= 0) return null;
            return (
              <div className="text-[10px] font-black uppercase tracking-widest font-mono text-white/60 px-1">
                {qtyNum} tickets × {raffle.price.toLocaleString()} coins ={' '}
                <span className={totalCost > walletBalance ? 'text-[#D32F2F]' : 'text-white'}>
                  {totalCost.toLocaleString()} COINS
                </span>
              </div>
            );
          })()}

          {joinError && (
            <div className="text-[10px] font-black uppercase tracking-widest font-mono text-[#D32F2F] px-1">{joinError}</div>
          )}
        </div>
      )}

    </div>
  );
};
