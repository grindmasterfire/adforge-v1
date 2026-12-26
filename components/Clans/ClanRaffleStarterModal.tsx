import React, { useState } from 'react';
import { handleClanSeedRaffle } from './clanRaffleActions';
import { TICKET_PRICE_MIN, TICKET_PRICE_MAX, SEED_STAKE_MIN, SEED_STAKE_MAX, ROYALTY_PRICE_MAX, ROYALTY_STAKE_MAX } from '../Raffles/raffleLimits';
import { useBrain } from '../../logic/brainfile';

interface ClanRaffleStarterModalProps {
  onClose: () => void;
  viewerWeight: number;
}

/**
 * ClanRaffleStarterModal Component
 * 
 * Replicates the visual identity of SeederForge.tsx for the alliance raffle system.
 * Allows eligible alliance officers to spin up new customized raffle drums.
 * 
 * Sizing Decisions for 375px:
 * - Uses a non-sticky scrollable container layout matching SeederForge.
 * - Width constraints on input fields and grid buttons are percentage-based (`w-full`, `grid-cols-2`)
 *   to guarantee 100% layout fidelity on standard 375px screens.
 * - Padding of `p-6` keeps the interior clear of frame edges while preserving content width.
 */
export const ClanRaffleStarterModal: React.FC<ClanRaffleStarterModalProps> = ({ onClose, viewerWeight }) => {
  const { acolyte } = useBrain();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [starterData, setStarterData] = useState<{
    name: string;
    price: string;
    ticketCount: string;
    type: string;
  }>({ 
    name: '', 
    price: '', 
    ticketCount: '', 
    type: 'COMMON_ALLIANCE_DRUM' 
  });

  // Royalty drums get the higher ceiling; everything else is 1-1,000
  const isRoyaltyDrum = starterData.type === 'ROYALTY_ALLIANCE_DRUM';
  const priceMax = isRoyaltyDrum ? ROYALTY_PRICE_MAX : TICKET_PRICE_MAX;
  const stakeMax = isRoyaltyDrum ? ROYALTY_STAKE_MAX : SEED_STAKE_MAX;

  // Ticket Law (same as SeederForge): pick a price, buy as many tickets as
  // the wallet allows; total = count x price, sent to the server as stake.
  const priceNum = parseInt(starterData.price) || 0;
  const countNum = parseInt(starterData.ticketCount) || 0;
  const totalCost = countNum * priceNum;
  const walletBalance = acolyte?.wallet_balance || 0;
  const isOverWallet = totalCost > walletBalance;
  const isOverStakeMax = totalCost > stakeMax;
  const isValid = starterData.name.trim() !== '' && priceNum >= TICKET_PRICE_MIN && priceNum <= priceMax && countNum >= 1 && totalCost >= SEED_STAKE_MIN && !isOverWallet && !isOverStakeMax;

  const handleStartDrum = async () => {
    if (!starterData.name.trim() || isSubmitting) return;

    // Weight check for exclusive Royalty drums
    if (starterData.type === 'ROYALTY_ALLIANCE_DRUM' && viewerWeight < 50) {
      setErrorMsg("REJECTED: ROYALTY DRUMS ARE FOR ROYALTY ONLY (BANNERMAN AND UP)");
      return;
    }

    // Same bounds as public drums (server enforces them in raffleLimits.ts)
    if (priceNum < TICKET_PRICE_MIN || priceNum > priceMax) {
      setErrorMsg(`REJECTED: TICKET PRICE MUST BE ${TICKET_PRICE_MIN}-${priceMax.toLocaleString()} COINS`);
      return;
    }
    if (countNum < 1 || countNum > 400) {
      setErrorMsg(`REJECTED: NUMBER OF TICKETS MUST BE 1-400`);
      return;
    }
    if (totalCost < SEED_STAKE_MIN || totalCost > stakeMax) {
      setErrorMsg(`REJECTED: TOTAL MUST BE ${SEED_STAKE_MIN}-${stakeMax.toLocaleString()} COINS`);
      return;
    }
    if (isOverWallet) {
      setErrorMsg(`REJECTED: TOTAL EXCEEDS YOUR WALLET BALANCE`);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await handleClanSeedRaffle({
        name: starterData.name.trim().toUpperCase(),
        price: priceNum,
        type: starterData.type,
        stake: totalCost
      });
      setIsSubmitting(false);
      onClose();
    } catch (error: any) {
      setIsSubmitting(false);
      const msg = error?.message || 'FAILED TO SEED DRUM';
      setErrorMsg(msg.toUpperCase());
    }
  };

  // Static types for selector grid matching SeederForge colors
  const clanTypes = [
    { id: 'COMMON_ALLIANCE_DRUM', label: 'ALLIANCE COMMONER', border: 'border-[#FF5E00]/60', text: 'text-[#FF5E00]' },
    { id: 'ROYALTY_ALLIANCE_DRUM', label: 'ALLIANCE ROYALTY', border: 'border-[#FFD600]/60', text: 'text-[#FFD600]' },
    { id: 'CAPPED', label: '100 TICKET RAPID', border: 'border-white/40', text: 'text-white' },
    { id: 'DAILY', label: 'DAILY UNCAPPED', border: 'border-[#D32F2F]/60', text: 'text-[#D32F2F]' },
    { id: 'WEEKLY', label: '7 DAY WEEKLY', border: 'border-white/40', text: 'text-white' },
    { id: 'MEGA_21', label: '21 DAY MEGA', border: 'border-[#FFF200]/60', text: 'text-[#FFF200]' }
  ];

  return (
    <div className="fixed inset-0 z-[8000] bg-black/95 backdrop-blur-2xl flex items-start justify-center px-4 py-10 overflow-y-auto no-scrollbar">
      <div className="bg-[#101014] border-2 border-[#FFD600] w-full max-w-lg p-6 my-4 rounded-[12px] flex flex-col gap-6 shadow-[0_0_150px_rgba(255,214,0,0.15)] font-mono animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto no-scrollbar">
        
        {/* HEADER */}
        <div className="flex justify-between items-center border-b border-white/5 pb-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-black text-[#FFD700] uppercase tracking-[0.3em]">CLAN SEEDER</h3>
            <span className="text-[8px] text-white/60 uppercase tracking-widest font-mono leading-none">SERIAL ISSUED BY GEMBOT AT SEED</span>
          </div>
          <button 
            onClick={onClose} 
            className="text-white/75 hover:text-white transition-colors uppercase font-black text-[10px] tracking-widest cursor-pointer"
          >
            NEVERMIND
          </button>
        </div>

        {/* FORM CONTAINER */}
        <div className="flex flex-col gap-6">
          
          {/* NAME INPUT */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">NAME YOUR DRUM</label>
            <input 
              value={starterData.name}
              onChange={(e) => setStarterData({...starterData, name: e.target.value.toUpperCase()})}
              placeholder="E.G. ALPHA STRIKE"
              className="bg-black border border-white/10 p-5 rounded-[8px] text-lg font-black text-[#FFF200] outline-none focus:border-[#FFD700] shadow-inner uppercase font-mono placeholder:text-white/60 w-full"
            />
          </div>

          {/* TYPE SELECTOR GRID */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">DRUM TYPE</label>
            <div className="grid grid-cols-2 gap-2 w-full">
              {clanTypes.map(t => (
                <button 
                  key={t.id}
                  onClick={() => {
                    const newPriceMax = t.id === 'ROYALTY_ALLIANCE_DRUM' ? ROYALTY_PRICE_MAX : TICKET_PRICE_MAX;
                    setStarterData({
                      ...starterData,
                      type: t.id,
                      // Cap the price when switching to a drum type with a lower ceiling
                      price: (parseInt(starterData.price) || 0) > newPriceMax ? String(newPriceMax) : starterData.price
                    });
                  }}
                  className={`p-3 rounded-[6px] border-2 text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer ${starterData.type === t.id ? `bg-white/5 ${t.border} ${t.text} shadow-lg` : 'bg-black/40 border-white/5 text-white/75 hover:text-white'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* TICKET PRICE INPUT */}
          <div className="flex flex-col gap-2">
            <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">TICKET PRICE</label>
            <div className="relative flex items-center">
              <input 
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={starterData.price}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  const num = parseInt(val) || 0;
                  const cappedVal = num > priceMax ? String(priceMax) : val;
                  setStarterData({...starterData, price: cappedVal});
                }}
                placeholder="10"
                className="bg-black border border-white/10 p-4 rounded-[8px] text-lg font-black text-[#FFD700] outline-none focus:border-[#FFD700] shadow-inner font-mono placeholder:text-white/60 w-full pr-24"
              />
              <span className="absolute right-4 text-xs font-black text-white/75 uppercase pointer-events-none">
                COINS
              </span>
            </div>
          </div>

          {/* NUMBER OF TICKETS */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <label className="text-[10px] text-white/75 uppercase font-black tracking-widest italic">NUMBER OF TICKETS</label>
              <span className="text-[9px] text-white/65 uppercase tracking-widest">Wallet: {walletBalance.toLocaleString()} coins</span>
            </div>
            <div className="relative flex items-center">
              <input 
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={starterData.ticketCount}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, '');
                  const num = parseInt(val) || 0;
                  // Cap the count so the total (count x price) never exceeds the server stake ceiling,
                  // and so the ticket batch stays inside the Firestore transaction write limit (400)
                  const maxByStake = priceNum > 0 ? Math.floor(stakeMax / priceNum) : 999;
                  const maxCount = Math.min(maxByStake, 400);
                  setStarterData({...starterData, ticketCount: num > maxCount ? String(maxCount) : val});
                }}
                placeholder="1"
                className="bg-black border border-white/10 p-4 rounded-[8px] text-lg font-black text-white outline-none focus:border-white shadow-inner font-mono placeholder:text-white/60 w-full pr-24"
              />
              <span className="absolute right-4 text-xs font-black text-white/75 uppercase pointer-events-none">
                TICKETS
              </span>
            </div>
            {isOverWallet && (
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#D32F2F]">
                Total exceeds your wallet balance.
              </div>
            )}
            {isOverStakeMax && (
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#D32F2F]">
                Total cannot exceed {stakeMax.toLocaleString()} coins.
              </div>
            )}
            {starterData.price !== '' && starterData.ticketCount !== '' && priceNum > 0 && countNum > 0 && (
              <div 
                className="text-[10px] font-mono uppercase tracking-wider text-right animate-in fade-in duration-200"
                style={{ color: isOverWallet || isOverStakeMax ? '#D32F2F' : '#FAFAFA' }}
              >
                {countNum.toLocaleString()} tickets × {priceNum.toLocaleString()} coins = {totalCost.toLocaleString()} coins
              </div>
            )}
          </div>

        </div>

        {/* ERROR MESSAGE DISPLAY */}
        {errorMsg && (
          <div className="bg-[#D32F2F]/10 border border-[#D32F2F] p-4 rounded-[8px] text-center font-mono">
            <p className="text-xs font-black text-[#D32F2F] tracking-wide uppercase">⚠️ SEEDING REJECTED</p>
            <p className="text-white/60 text-[9px] uppercase font-bold tracking-widest mt-1">{errorMsg}</p>
          </div>
        )}

        {/* START DRUM BUTTON */}
        <button 
          onClick={handleStartDrum}
          disabled={!isValid || isSubmitting}
          className="bg-[#FFD600] hover:bg-white text-black py-6 rounded-[8px] font-black uppercase text-xs tracking-[0.6em] transition-all shadow-2xl active:scale-95 disabled:opacity-20 disabled:grayscale border-b-4 border-[#B8860B] cursor-pointer"
        >
          {isSubmitting ? 'SEEDING DRUM...' : 'START DRUM'}
        </button>

        {/* WHAT SEEDING MEANS */}
        <div className="bg-[#16161E]/95 border-2 border-dashed border-[#FFD600]/40 p-4 rounded-[12px]">
          <h4 className="text-xs font-black text-[#FFD700] uppercase tracking-[0.3em] italic mb-3 border-b border-white/5 pb-2">
            What Seeding Means
          </h4>
          <p className="text-[10px] leading-relaxed text-white/70 font-mono uppercase">
            Starting a drum makes you its originator — you're not joining a raffle someone else already built, you're building it yourself. That means you pick a ticket price and buy as many tickets as your wallet allows — the total comes straight out of your purse, and every ticket you buy is yours in the drum.
          </p>
          <p className="text-[10px] leading-relaxed text-white/70 mt-3 font-mono uppercase">
            Every drum runs on a real clock the moment it goes public, and no raffle exists past its expiration. It takes two or more acolytes for a drum to properly turn — if you're the only one who ever joins, the drum still spins right on schedule when the timer runs out, and it still pays out the same split.
          </p>
        </div>

      </div>
    </div>
  );
};
