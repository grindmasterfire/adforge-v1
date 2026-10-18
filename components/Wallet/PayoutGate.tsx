import React, { useState, useEffect } from 'react';
import { PAYOUT_MIN } from '../../logic/physics';
import { db, callFunction } from '../../logic/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { PAYOUT_METHOD_TILES } from './payoutMethods';

interface PayoutGateProps {
  balance: number;
  isAuthReady: boolean;
}

/**
 * PAYOUT_GATE - INDUSTRY STANDARD EXTRACTION
 * Role: Professional financial conduit for Acolyte rewards.
 * Logic: Enforces $5.00 (5000 Coin) minimum via dynamic gating and server-side verification.
 */
const PayoutGate: React.FC<PayoutGateProps> = ({ balance, isAuthReady }) => {
  const [isConstructionPhase, setIsConstructionPhase] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState(PAYOUT_MIN);

  // Construction Phase Lock — Play Store compliance, Sprint 12 Day 2.
  useEffect(() => {
    if (!isAuthReady) return;
    const configRef = doc(db, 'config', 'platform');
    const unsubscribe = onSnapshot(configRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setIsConstructionPhase(!!data.construction_phase);
      }
    }, (err) => {
      // Config stream failure is non-critical — platform stays in default (unlocked) state
    });
    return () => unsubscribe();
  }, [isAuthReady]);

  const isLocked = isConstructionPhase || balance < PAYOUT_MIN || withdrawAmount < PAYOUT_MIN || withdrawAmount > balance;
  const remaining = Math.max(0, PAYOUT_MIN - balance);
  // Exact cents: 1,000 coins = $1.00 (server pays coinAmount / 10 cents)
  const usdAmount = withdrawAmount / 1000;
  const googlePlayBonus = Math.floor(withdrawAmount / 10 * 1.10) / 100;

  const [initiatedMethod, setInitiatedMethod] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  // Where the money goes; one payout account per AdForge account (server-checked)
  const [destination, setDestination] = useState('');
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const getMethodString = (id: string): string => {
    switch (id) {
      case 'paypal': return 'PAYPAL';
      case 'venmo': return 'VENMO';
      case 'cashapp': return 'CASHAPP';
      case 'googleplay': return 'GOOGLE_PLAY';
      default: return id.toUpperCase();
    }
  };

  // First tap picks the method and asks for the destination; the confirm
  // button sends it. All checks (balance, duplicate account) are server-side.
  const handlePayoutClick = (id: string) => {
    if (isLocked || isProcessing) return;
    setSelectedMethod(getMethodString(id));
    setPayoutError(null);
  };

  const submitPayout = async () => {
    if (!selectedMethod || !destination.trim() || isProcessing) return;
    setIsProcessing(true);
    setPayoutError(null);
    try {
      await callFunction<{ success: boolean }>('executePayout', { method: selectedMethod, coinAmount: withdrawAmount, destination: destination.trim() });
      setInitiatedMethod(selectedMethod);
      setDestination('');
    } catch (err: any) {
      setPayoutError(err?.message || 'Payout could not be started.');
    } finally {
      setIsProcessing(false);
    }
  };

  const methods = PAYOUT_METHOD_TILES;

  return (
    <div className="flex flex-col gap-6 font-mono w-full">
      {/* TERMINAL STATUS BAR */}
      {isLocked && (
        isConstructionPhase ? (
          <div className="w-full bg-[#21222C]/90 border border-[#FF6D00]/50 p-6 rounded-[8px] flex flex-col items-center justify-center text-center gap-2 animate-in fade-in duration-300 shadow-md" id="construction-phase-lock-banner">
            {/* Construction Phase Lock — Play Store compliance, Sprint 12 Day 2. */}
            <span className="text-[#FF6D00] font-black text-xs uppercase tracking-[0.2em]">
              CONSTRUCTION PHASE ACTIVE
            </span>
            <span className="text-white/90 text-xs font-bold leading-relaxed max-w-xl">
              AdCoins are accumulating on your ledger and are yours. 
              Redemption opens once the co-op retained assets account 
              reaches operating threshold. You will be notified.
            </span>
          </div>
        ) : (
          <div className="w-full bg-[#D32F2F] p-4 rounded-[8px] flex items-center justify-center animate-in fade-in duration-300">
            <span className="text-white font-black text-xs uppercase tracking-widest text-center">
              TERMINAL GATED: INCREASE PRODUCTION BY {remaining.toLocaleString()} COINS TO UNLOCK EXTRACTION.
            </span>
          </div>
        )
      )}

      {/* AMOUNT SELECTOR */}
      {!isLocked ? (
        <div className="w-full bg-[#21222C]/70 backdrop-blur-md p-5 border border-[#D32F2F] shadow-[0_0_20px_rgba(0,0,0,0.4)] rounded-[12px] flex flex-col gap-4">
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-white/65 uppercase tracking-[0.3em] font-black">Withdrawal Amount</span>
            <span className="text-sm font-black text-[#FAFAFA]">{withdrawAmount.toLocaleString()} coins</span>
          </div>
          <input
            type="range"
            min={PAYOUT_MIN}
            max={balance - (balance % 10)}
            step={10}
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(Number(e.target.value))}
            className="w-full h-2 bg-black/60 rounded-lg appearance-none cursor-pointer accent-[#FFD600]"
          />
          <div className="flex justify-between items-end gap-2 text-[11px]">
            <div className="flex flex-col gap-1">
              <span className="text-white/80 uppercase tracking-[0.2em]">USD</span>
              <span className="font-black text-white">${usdAmount.toFixed(2)}</span>
            </div>
            {selectedMethod === 'GOOGLE_PLAY' && (
              <div className="flex flex-col gap-1 text-right">
                <span className="text-white/80 uppercase tracking-[0.2em]">Google Play Bonus</span>
                <span className="font-black text-[#4285F4]">${googlePlayBonus.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* DESTINATION: shown once a method is picked */}
      {!isLocked && selectedMethod && (
        <div className="w-full bg-[#21222C]/70 p-4 border border-white/10 rounded-[12px] flex flex-col gap-3">
          <span className="text-[10px] text-white/75 uppercase tracking-[0.2em] font-black">
            Send to · {methods.find(m => getMethodString(m.id) === selectedMethod)?.field}
          </span>
          <input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="bg-black border border-white/10 p-3 rounded-[8px] text-sm text-white outline-none focus:border-[#FFD600]"
          />
          <button
            onClick={submitPayout}
            disabled={!destination.trim() || isProcessing}
            className="w-full bg-[#FFD600] text-black py-3 rounded-[8px] text-[10px] font-black uppercase tracking-widest disabled:opacity-50"
          >
            {isProcessing ? 'SENDING...' : `CASH OUT ${withdrawAmount.toLocaleString()} COINS`}
          </button>
          {payoutError && <span className="text-[10px] text-[#D32F2F] font-black uppercase tracking-widest">{payoutError}</span>}
        </div>
      )}

      {/* EXTRACTION GRID */}
      <div className="grid grid-cols-2 gap-4"> {/* Mobile-only layout optimization: strict 2-column layout without responsive breakpoints */}
        {methods.map((method) => (
          <button
            key={method.id}
            disabled={isLocked || isProcessing}
            onClick={() => handlePayoutClick(method.id)}
            className={`relative flex flex-col items-center justify-center h-28 rounded-[12px] transition-all duration-300 group overflow-hidden ${
              isLocked ? 'grayscale opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] hover:shadow-2xl active:scale-95'
            }`}
            style={{ backgroundColor: method.bg }}
          >
            {/* PRESTIGE NODE (+10% BONUS) */}
            {method.bonus && (
              <div className="absolute top-3 right-3 bg-[#4285F4] px-2.5 py-1 rounded-full shadow-lg z-20">
                <span className="text-white text-[9px] font-black uppercase tracking-widest">+10% BONUS</span>
              </div>
            )}

            {/* BRAND SIGIL */}
            <div className="mb-2 transform transition-transform group-hover:scale-110">
              {method.sigil}
            </div>

            {/* BRAND LABEL */}
            {initiatedMethod === getMethodString(method.id) ? (
              <span className="text-[#FFD600] font-black text-sm uppercase tracking-[0.1em] animate-pulse">
                [ PAYOUT INITIATED ]
              </span>
            ) : (
              <span className={`${method.labelColor} font-black text-[10px] uppercase tracking-[0.2em]`}>
                {method.name}
              </span>
            )}

            {/* HOVER GLOW */}
            {!isLocked && (
              <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default PayoutGate;
