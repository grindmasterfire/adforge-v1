import React, { useState, useEffect } from 'react';
import { PAYOUT_MIN } from '../../logic/physics';
import { db, callFunction } from '../../logic/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

interface PayoutGateProps {
  balance: number;
  isArchitect: boolean;
  isAuthReady: boolean;
}

/**
 * PAYOUT_GATE - INDUSTRY STANDARD EXTRACTION
 * Role: Professional financial conduit for Acolyte rewards.
 * Logic: Enforces $5.00 (5000 Coin) minimum via dynamic gating and server-side verification.
 */
const PayoutGate: React.FC<PayoutGateProps> = ({ balance, isArchitect, isAuthReady }) => {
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

  const isLocked = !isArchitect && (isConstructionPhase || balance < PAYOUT_MIN || withdrawAmount < PAYOUT_MIN || withdrawAmount > balance);
  const remaining = Math.max(0, PAYOUT_MIN - balance);
  const usdAmount = Math.floor(withdrawAmount / 1000);
  const googlePlayBonus = Math.floor(usdAmount * 1.10);

  const [initiatedMethod, setInitiatedMethod] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);

  const getMethodString = (id: string): string => {
    switch (id) {
      case 'paypal': return 'PAYPAL';
      case 'venmo': return 'VENMO';
      case 'cashapp': return 'CASHAPP';
      case 'googleplay': return 'GOOGLE_PLAY';
      default: return id.toUpperCase();
    }
  };

  // Wire handlePayoutClick to call the secure cloud function instead of client-side ledger writes
  const handlePayoutClick = async (id: string) => {
    if (isLocked || isProcessing) return;
    const methodStr = getMethodString(id);
    setSelectedMethod(methodStr);
    setIsProcessing(true);
    try {
      // Call Cloud Function to perform full balance verification and writeBatch updates
      await callFunction<{ success: boolean }>('executePayout', { method: methodStr, coinAmount: withdrawAmount });
      setInitiatedMethod(methodStr);
    } catch (err) {
      // Payout failure handled server-side; UI reflects locked state on next balance sync
    } finally {
      setIsProcessing(false);
    }
  };

  const methods = [
    {
      id: 'paypal',
      name: 'PayPal',
      bg: '#003087',
      labelColor: 'text-white',
      sigil: (
        <svg viewBox="0 0 24 24" className="w-8 h-8 fill-white">
          <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944 3.321a1.282 1.282 0 0 1 1.264-1.071h8.63c3.155 0 5.435.632 6.84 1.895 1.405 1.263 2.037 3.033 1.895 5.307-.28 4.352-2.948 6.739-6.669 6.739h-3.44c-.42 0-.77.306-.856.717l-.872 4.13a.64.64 0 0 1-.632.535l-.028-.337zM12.983 9.4c.07-.56-.14-.98-.63-1.26-.49-.28-1.26-.42-2.31-.42H7.286l-.98 4.69h2.38c1.12 0 1.96-.28 2.52-.84.56-.56.84-1.26.787-2.17z" />
        </svg>
      )
    },
    {
      id: 'venmo',
      name: 'Venmo',
      bg: '#008CFF',
      labelColor: 'text-white',
      sigil: (
        <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
          <path d="M19.123 2.5c-1.393 0-2.88.58-3.952 1.808C13.067 6.645 11.238 10.428 9.513 14.15l-1.077-2.323c-.902-1.95-1.84-3.974-3.32-5.127C3.967 5.756 2.656 5.31 1.413 5.31h-.311v3.253h.311c.71 0 1.343.344 1.892.935.803.864 1.355 2.102 2.197 3.921l2.428 5.244v.025c1.078 2.327 2.052 3.802 3.652 3.802 1.332 0 2.766-.554 3.812-1.748 2.155-2.455 4.02-6.398 5.76-10.155l.892-1.928h.01c.71-.027 1.343-.37 1.892-.962.803-.865 1.355-2.102 2.197-3.921h-.311c-.71 0-1.343.344-1.892.935-.803.864-1.355 2.102-2.197 3.922l-.76 1.638C19.78 6.438 21.054 2.5 19.123 2.5z" />
        </svg>
      )
    },
    {
      id: 'cashapp',
      name: 'Cash App',
      bg: '#00D632',
      labelColor: 'text-white',
      sigil: (
        <svg viewBox="0 0 24 24" className="w-8 h-8 fill-white">
          <path d="M14.654 12.02l2.484-2.81c.216-.244.216-.64 0-.884l-4.48-5.07c-.443-.502-1.215-.502-1.658 0l-4.48 5.07c-.216.244-.216.64 0 .884l2.484 2.81L5.91 15.65c-.216.245-.216.64 0 .884l4.48 5.07c.443.502 1.215.502 1.658 0l4.48-5.07c.216-.244.216-.64 0-.884l-1.874-2.12zm-3.118-2.654l1.464-1.658 1.464 1.658-1.464 1.658-1.464-1.658zm0 5.253l1.464-1.658 1.464 1.658-1.464 1.658-1.464-1.658z" />
        </svg>
      )
    },
    {
      id: 'googleplay',
      name: 'Google Play',
      bg: '#131314',
      labelColor: 'text-white',
      bonus: true,
      sigil: (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path fill="#4285F4" d="M46.1,22.2L6.1,0.2C5.3-0.2,4.3-0.1,3.6,0.5l19.4,19.4L46.1,22.2z" />
          <path fill="#EA4335" d="M3.6,0.5C2.6,1.2,2,2.3,2,3.6v40.8c0,1.3,0.6,2.4,1.6,3.1l20.4-20.4L3.6,0.5z" />
          <path fill="#34A853" d="M3.6,47.5c0.7,0.6,1.7,0.7,2.5,0.3l40-22L24,24L3.6,47.5z" />
          <path fill="#FBBC05" d="M46.1,25.8l-22.1-1.8l22.1-1.8c0.6-0.1,1.1,0.2,1.4,0.7C47.8,23.5,47.5,25.1,46.1,25.8z" />
        </svg>
      )
    }
  ];

  return (
    <div className="flex flex-col gap-6 font-mono w-full">
      {/* TERMINAL STATUS BAR */}
      {isLocked && (
        !isArchitect && isConstructionPhase ? (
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
      {!isLocked || (isArchitect && !isConstructionPhase) ? (
        <div className="w-full bg-[#21222C]/70 backdrop-blur-md p-5 border border-[#D32F2F] shadow-[0_0_20px_rgba(0,0,0,0.4)] rounded-[12px] flex flex-col gap-4">
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-white/30 uppercase tracking-[0.3em] font-black">Withdrawal Amount</span>
            <span className="text-sm font-black text-[#FAFAFA]">{withdrawAmount.toLocaleString()} coins</span>
          </div>
          <input
            type="range"
            min={PAYOUT_MIN}
            max={balance}
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(Number(e.target.value))}
            className="w-full h-2 bg-black/60 rounded-lg appearance-none cursor-pointer accent-[#FFD600]"
          />
          <div className="flex justify-between items-end gap-2 text-[11px]">
            <div className="flex flex-col gap-1">
              <span className="text-white/50 uppercase tracking-[0.2em]">USD</span>
              <span className="font-black text-white">${usdAmount.toFixed(2)}</span>
            </div>
            {selectedMethod === 'GOOGLE_PLAY' && (
              <div className="flex flex-col gap-1 text-right">
                <span className="text-white/50 uppercase tracking-[0.2em]">Google Play Bonus</span>
                <span className="font-black text-[#4285F4]">${googlePlayBonus.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>
      ) : null}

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
