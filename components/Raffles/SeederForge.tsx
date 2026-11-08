import { TICKET_PRICE_MAX, SEED_STAKE_MIN, SEED_STAKE_MAX } from './raffleLimits';
import React, { useState } from 'react';
import { RaffleType, TIER_CONFIG } from './constants';
import { useBrain } from '../../logic/brainfile';

interface SeederForgeProps { // Inline comment: Interface contract defining props for the SeederForge component
  onClose: () => void; // Inline comment: Callback trigger to close modal
  onExecute: (name: string, price: number, type: RaffleType, stake: number) => void; // Seeding transaction executor — stake is the TOTAL coins (ticket count x ticket price), charged to the wallet and seeded into the pot
  forcedType?: RaffleType; // Inline comment: Optional forcedType prop to lock/default specific drum types
  allowedTypes?: RaffleType[];
} // Inline comment: End of props interface definition

/**
 * SEEDER_FORGE - THE INITIATION
 * Dedicated modal for forging new drums.
 * Price Law: 1 - 1,000 Coins per ticket.
 * Ticket Law: buy as many tickets as your wallet allows; total = count x price.
 * The server issues one ticket per ticket bought (raffleSeed.ts).
 */
// Shared 1-1,000 coin bounds (server enforces them in functions/src/raffleLimits.ts)

export const SeederForge: React.FC<SeederForgeProps> = ({ onClose, onExecute, forcedType, allowedTypes }) => { // Inline comment: Destructured component parameter mapping including forcedType
  const { acolyte } = useBrain(); // Inline comment: Hook query to retrieve the active acolyte balance context
  const [name, setName] = useState(''); // Inline comment: Dynamic text tracking drum moniker
  const [price, setPrice] = useState<string>(''); // Inline comment: Dynamic text tracking ticket cost
  const [ticketCount, setTicketCount] = useState<string>(''); // Number of tickets to buy — as many as the wallet allows
  const [type, setType] = useState<RaffleType>(forcedType ?? (allowedTypes && allowedTypes.length > 0 ? allowedTypes[0] : 'CAPPED')); // 'CAPPED' is the valid default — 'DAILY_CAPPED' does not exist in RaffleType union

  const countNum = parseInt(ticketCount) || 0;
  const priceNum = parseInt(price) || 0;
  const totalCost = countNum * priceNum;
  const walletBalance = acolyte?.wallet_balance || 0;
  const isOverWallet = totalCost > walletBalance;
  const isOverStakeMax = totalCost > SEED_STAKE_MAX;
  const isValid = name.trim() !== '' && priceNum >= 1 && countNum >= 1 && totalCost >= SEED_STAKE_MIN && !isOverWallet && !isOverStakeMax;

  const handleExecute = () => { // Inline comment: Modal validation completion trigger
    if (!isValid) return; // Protect against empty values, under-minimum total, and over-wallet / over-ceiling totals
    onExecute(name.toUpperCase(), priceNum, type, totalCost); // Forward parameters — stake is the total coins (count x price)
  }; // Inline comment: End of execution function

  // Sprint 14: Mobile clipping & scrollbar hiding fix - top alignment, vertical padding, no-scrollbar, and input polish
  return (
    <div className="fixed inset-0 z-[8000] bg-black/95 backdrop-blur-2xl flex items-start justify-center px-4 py-10 overflow-y-auto no-scrollbar">
      <div className="bg-[#101014] border-2 border-[#FFD600] w-full max-w-lg p-6 my-4 rounded-[12px] flex flex-col gap-6 shadow-[0_0_150px_rgba(255,214,0,0.15)] font-mono animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center border-b border-white/5 pb-4">
          <h3 className="text-sm font-black text-[#FFD700] uppercase tracking-[0.3em]">RAFFLE SEEDER</h3>
          <button onClick={onClose} className="text-white/75 hover:text-white transition-colors uppercase font-black text-[10px] tracking-widest">NEVERMIND</button>
        </div>

        <div className="flex flex-col gap-6">
          {/* NAME YOUR DRUM */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">NAME YOUR DRUM</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.toUpperCase())}
              placeholder="e.g. Alpha Strike"
              className="bg-black border border-white/10 p-5 rounded-[8px] text-lg font-black text-[#FFF200] outline-none focus:border-[#FFD700] shadow-inner uppercase font-mono placeholder:text-white/60"
            />
          </div>

          {/* TYPE SELECTOR (CHROMATIC SOLDER) */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">DRUM TYPE</label>
            <div className="grid grid-cols-2 gap-2">
              {((allowedTypes || ['CAPPED', 'DAILY_UNCAPPED', 'WEEKLY', 'MEGA_21']) as RaffleType[]).map(t => {
                const config = TIER_CONFIG[t];
                return (
                  <button 
                    key={t}
                    onClick={() => {
                      setType(t);
                      // One price cap for every drum type
                      if ((parseInt(price) || 0) > TICKET_PRICE_MAX) setPrice(String(TICKET_PRICE_MAX));
                    }}
                    className={`p-3 rounded-[6px] border-2 text-[9px] font-black uppercase tracking-widest transition-all ${type === t ? `bg-white/5 ${config?.border || 'border-white'} ${config?.text || 'text-white'} shadow-lg` : 'bg-black/40 border-white/5 text-white/75 hover:text-white'}`}
                  >
                    {config?.label || t.replace(/_/g, ' ')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TICKET PRICE INPUT */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">TICKET PRICE</label>
            <input 
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={price}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                const num = parseInt(val) || 0;
                setPrice(num > TICKET_PRICE_MAX ? String(TICKET_PRICE_MAX) : val);
              }}
              placeholder=""
              className="bg-black border border-white/10 p-4 rounded-[8px] text-lg font-black text-[#FFD700] outline-none focus:border-[#FFD700] shadow-inner font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-white/60"
            />
          </div>

          {/* NUMBER OF TICKETS */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-baseline">
              <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">NUMBER OF TICKETS</label>
              <span className="text-[9px] text-white/65 uppercase tracking-widest font-mono">Wallet: {walletBalance.toLocaleString()} coins</span>
            </div>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={ticketCount}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                const num = parseInt(val) || 0;
                // Cap the count so the total (count x price) never exceeds the server stake ceiling,
                // and so the ticket batch stays inside the Firestore transaction write limit (400)
                const maxByStake = priceNum > 0 ? Math.floor(SEED_STAKE_MAX / priceNum) : 999;
                const maxCount = Math.min(maxByStake, 400);
                setTicketCount(num > maxCount ? String(maxCount) : val);
              }}
              placeholder=""
              className="bg-black border border-white/10 p-4 rounded-[8px] text-lg font-black text-[#FFD700] outline-none focus:border-[#FFD700] shadow-inner font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:text-white/60"
            />
            {isOverWallet && (
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#D32F2F]">
                Total exceeds your wallet balance.
              </div>
            )}
            {isOverStakeMax && (
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#D32F2F]">
                Total cannot exceed {SEED_STAKE_MAX.toLocaleString()} coins.
              </div>
            )}
            {price !== '' && ticketCount !== '' && priceNum > 0 && countNum > 0 && (
              <div 
                className="text-[10px] font-mono uppercase tracking-wider text-right animate-in fade-in duration-200"
                style={{ color: isOverWallet || isOverStakeMax ? '#D32F2F' : '#FAFAFA' }}
              >
                {countNum.toLocaleString()} tickets × {priceNum.toLocaleString()} coins = {totalCost.toLocaleString()} coins
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleExecute}
          disabled={!isValid}
          className="bg-[#FFD600] hover:bg-white text-black py-6 rounded-[8px] font-black uppercase text-xs tracking-[0.6em] transition-all shadow-2xl active:scale-95 disabled:opacity-20 disabled:grayscale border-b-4 border-[#B8860B]"
        >
          START DRUM
        </button>

        <div className="bg-[#16161E]/95 border-2 border-dashed border-[#FFD600]/40 p-4 rounded-[12px]">
          <h4 className="text-xs font-black text-[#FFD700] uppercase tracking-[0.3em] italic mb-3 border-b border-white/5 pb-2">
            What Seeding Means
          </h4>
          <p className="text-[10px] leading-relaxed text-white/70">
            Starting a drum makes you its originator — you're not joining a raffle someone else already built, you're building it yourself. That means you pick a ticket price and buy as many tickets as your wallet allows — the total comes straight out of your purse, and every ticket you buy is yours in the drum.
          </p>
          <p className="text-[10px] leading-relaxed text-white/70 mt-3">
            Every drum runs on a real clock the moment it goes public, and no raffle exists past its expiration. It takes two or more acolytes for a drum to properly turn — if you're the only one who ever joins, the drum still spins right on schedule when the timer runs out, and it still pays out the same 75/15/10 split as any other. You just happen to be the only entrant, so you get back what the math says you get back. The raffle cult continues either way.
          </p>
        </div>
      </div>
    </div>
  );
};
