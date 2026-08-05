import React, { useState } from 'react';
import { RaffleType, TIER_CONFIG } from './constants';
import { useBrain } from '../../logic/brainfile';

interface SeederForgeProps { // Inline comment: Interface contract defining props for the SeederForge component
  onClose: () => void; // Inline comment: Callback trigger to close modal
  onExecute: (name: string, price: number, type: RaffleType, stake: number) => void; // Inline comment: Seeding transaction executor
  forcedType?: RaffleType; // Inline comment: Optional forcedType prop to lock/default specific drum types
  allowedTypes?: RaffleType[];
} // Inline comment: End of props interface definition

/**
 * SEEDER_FORGE - THE INITIATION
 * Dedicated modal for forging new drums.
 * Price Law: 1 - 1,000 Coins.
 * Stake Requirement: Minimum 1,000 coins ($1.00).
 */
// Server floor (raffleSeed.ts / clanRaffle.ts, Package 4 Task 1) — mirrored here so the
// client rejects an under-minimum stake before ever calling the Cloud Function.
const MIN_STAKE = 1000;

export const SeederForge: React.FC<SeederForgeProps> = ({ onClose, onExecute, forcedType, allowedTypes }) => { // Inline comment: Destructured component parameter mapping including forcedType
  const { acolyte } = useBrain(); // Inline comment: Hook query to retrieve the active acolyte balance context
  const [name, setName] = useState(''); // Inline comment: Dynamic text tracking drum moniker
  const [price, setPrice] = useState<string>(''); // Inline comment: Dynamic text tracking ticket cost
  const [stake, setStake] = useState<string>(''); // Inline comment: Dynamic text tracking opening purchase size
  const [type, setType] = useState<RaffleType>(forcedType ?? (allowedTypes && allowedTypes.length > 0 ? allowedTypes[0] : 'DAILY_CAPPED')); // Inline comment: Changed initial state default to DAILY_CAPPED and added forcedType fallback support

  const isStakeBelowMin = stake !== '' && (parseInt(stake) || 0) < MIN_STAKE;

  const handleExecute = () => { // Inline comment: Modal validation completion trigger
    if (!name.trim() || price === '' || stake === '' || isStakeBelowMin) return; // Inline comment: Protect against empty values and under-minimum stake
    onExecute(name.toUpperCase(), parseInt(price) || 0, type, parseInt(stake) || 0); // Inline comment: Forward parameters to the execution handler
  }; // Inline comment: End of execution function

  // Sprint 14: Mobile clipping & scrollbar hiding fix - top alignment, vertical padding, no-scrollbar, and input polish
  return (
    <div className="fixed inset-0 z-[8000] bg-black/95 backdrop-blur-2xl flex items-start justify-center px-4 py-10 overflow-y-auto no-scrollbar">
      <div className="bg-[#101014] border-2 border-[#FFD600] w-full max-w-lg p-6 my-4 rounded-[12px] flex flex-col gap-6 shadow-[0_0_150px_rgba(255,214,0,0.15)] font-mono animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center border-b border-white/5 pb-4">
          <h3 className="text-sm font-black text-[#FFD700] uppercase tracking-[0.3em]">RAFFLE SEEDER</h3>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors uppercase font-black text-[10px] tracking-widest">NEVERMIND</button>
        </div>

        <div className="flex flex-col gap-6">
          {/* NAME YOUR DRUM */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/40 uppercase font-black tracking-widest italic">NAME YOUR DRUM</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.toUpperCase())}
              placeholder="e.g. Alpha Strike"
              className="bg-black border border-white/10 p-5 rounded-[8px] text-lg font-black text-[#FFF200] outline-none focus:border-[#FFD700] shadow-inner uppercase font-mono placeholder:text-white/20"
            />
          </div>

          {/* TYPE SELECTOR (CHROMATIC SOLDER) */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/40 uppercase font-black tracking-widest italic">DRUM TYPE</label>
            <div className="grid grid-cols-2 gap-2">
              {((allowedTypes || ['CAPPED', 'DAILY_UNCAPPED', 'WEEKLY', 'MEGA_21']) as RaffleType[]).map(t => {
                const config = TIER_CONFIG[t];
                return (
                  <button 
                    key={t}
                    onClick={() => {
                      setType(t);
                      const maxPrice = t === 'CREW_COMMONER_DRUM' ? 5000 : (t === 'CREW_ROYALTY_DRUM' ? 10000 : 1000);
                      const currentPrice = parseInt(price) || 0;
                      if (currentPrice > maxPrice) {
                        setPrice(maxPrice.toString());
                      }
                    }}
                    className={`p-3 rounded-[6px] border-2 text-[9px] font-black uppercase tracking-widest transition-all ${type === t ? `bg-white/5 ${config?.border || 'border-white'} ${config?.text || 'text-white'} shadow-lg` : 'bg-black/40 border-white/5 text-white/40 hover:text-white'}`}
                  >
                    {config?.label || t.replace(/_/g, ' ')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TICKET PRICE INPUT */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/40 uppercase font-black tracking-widest italic">TICKET PRICE</label>
            <input 
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={price}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                const num = parseInt(val) || 0;
                const maxPrice = type === 'CREW_COMMONER_DRUM' ? 5000 : (type === 'CREW_ROYALTY_DRUM' ? 10000 : 1000);
                if (num > maxPrice) {
                  setPrice(maxPrice.toString());
                } else {
                  setPrice(val);
                }
              }}
              placeholder=""
              className="bg-black border border-white/10 p-4 rounded-[8px] text-lg font-black text-[#FFD700] outline-none focus:border-[#FFD700] shadow-inner font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-white/20"
            />
          </div>

          {/* OPENING STAKE */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-baseline">
              <label className="text-[10px] text-white/40 uppercase font-black tracking-widest italic">OPENING STAKE</label>
              <span className="text-[8px] text-white/20 uppercase tracking-widest font-mono">Minimum 1,000 coins ($1.00)</span>
            </div>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={stake}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                setStake(val);
              }}
              placeholder=""
              className="bg-black border border-white/10 p-4 rounded-[8px] text-lg font-black text-[#FFD700] outline-none focus:border-[#FFD700] shadow-inner font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-white/20"
            />
            {isStakeBelowMin && (
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#D32F2F]">
                Stake must be at least {MIN_STAKE.toLocaleString()} coins.
              </div>
            )}
            {price !== '' && stake !== '' && (parseInt(price) || 0) > 0 && (parseInt(stake) || 0) > 0 && (
              <div 
                className="text-[10px] font-mono uppercase tracking-wider text-right animate-in fade-in duration-200"
                style={{ color: ((parseInt(stake) || 0) * (parseInt(price) || 0)) > (acolyte?.wallet_balance || 0) ? '#D32F2F' : '#FAFAFA' }}
              >
                {stake} tickets × {price} coins = {((parseInt(stake) || 0) * (parseInt(price) || 0)).toLocaleString()} coins
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleExecute}
          disabled={!name.trim() || price === '' || stake === '' || isStakeBelowMin}
          className="bg-[#FFD600] hover:bg-white text-black py-6 rounded-[8px] font-black uppercase text-xs tracking-[0.6em] transition-all shadow-2xl active:scale-95 disabled:opacity-20 disabled:grayscale border-b-4 border-[#B8860B]"
        >
          START DRUM
        </button>

        <div className="bg-[#16161E]/95 border-2 border-dashed border-[#FFD600]/40 p-4 rounded-[12px]">
          <h4 className="text-xs font-black text-[#FFD700] uppercase tracking-[0.3em] italic mb-3 border-b border-white/5 pb-2">
            What Seeding Means
          </h4>
          <p className="text-[10px] leading-relaxed text-white/70">
            Starting a drum makes you its originator — you're not joining a raffle someone else already built, you're building it yourself. That means you fund the opening stake out of your own wallet, and there's no upper limit beyond what you can actually afford: seed as big or as small a drum as your balance allows.
          </p>
          <p className="text-[10px] leading-relaxed text-white/70 mt-3">
            Every drum runs on a real clock the moment it goes public, and no raffle exists past its expiration. It takes two or more acolytes for a drum to properly turn — if you're the only one who ever joins, the drum still spins right on schedule when the timer runs out, and it still pays out the same 75/15/10 split as any other. You just happen to be the only entrant, so you get back what the math says you get back. The raffle cult continues either way.
          </p>
        </div>
      </div>
    </div>
  );
};