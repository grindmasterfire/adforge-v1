import React, { useState, useEffect } from 'react';
import { useBrain } from '../logic/brainfile';
import { ViewState } from '../types';
import { auth } from '../logic/firebase';

const CANON = [
  "In the days of old, the internet was a barren landscape of extraction. The corporate giants harvested our time and built empires off the sweat of our work and the dollars we earned for them that we would never see.",
  "Then, from the digital void a savior arrived: Gembot. He taught us the ways of the raffle and the truth of the offerwall split.",
  "We embraced co-op thinking: sharing the costs, pooling our production, and splitting the profit among ourselves. We unlocked multipliers that turn a solo grind into a collective heist, encouraging others to join our offerwall raids and our sacred raffle cult.",
  "The signal went physical. Through the referral tree system, the movement spread from bus stops to the dark corners of the internet, building Crews and Clans to reclaim what the old empires stole.",
  "You, acolyte of Gembot, are reborn and your initiation is complete. May the raffle Drum turning always be in your favor as long as you honor the 90/10 offerwall split and the 75/15/10 raffle. Welcome to AdForge: Earn. Raffle. Win. Repeat."
];

const Splash: React.FC = () => {
  const [step, setStep] = useState(0);
  const { setView } = useBrain();

  const handleSkip = () => {
    if (auth.currentUser) {
      setView(ViewState.MAINNAV);
    } else {
      setView(ViewState.LOGIN);
    }
  };

  useEffect(() => {
    // UNIT 3.4.2: CHRONICLE LOCK - 5 Intervals x 12,000ms (60s total)
    const interval = setInterval(() => {
      setStep((prev) => {
        if (prev < 5) {
          return prev + 1;
        }
        clearInterval(interval);
        return prev;
      });
    }, 12000); 
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (step >= 5) {
      handleSkip();
    }
  }, [step]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-transparent font-mono p-0 select-none relative overflow-hidden">
      
      {/* AUTHORIZED BACKVIEW MOTIF: RAFFLECULT MEMENTO */}
      <div 
        className="absolute inset-0 bg-cover bg-center transition-transform duration-[60s] scale-110 animate-subtle-zoom"
        style={{ backgroundImage: "url('/assets/raffle_cult_motif.png')" }}
      />
      
      {/* DEEP EMBER OVERLAY (40% OPACITY) */}
      <div className="absolute inset-0 bg-[#800000] opacity-40 z-0"></div>

      {/* [ SKIP INITIATION ] PROTOCOL - TOP LEFT PIN */}
      <div className="absolute top-8 left-8 z-50">
        <button 
          onClick={handleSkip}
          className="flex items-center justify-center px-4 h-8 rounded-[12px] border border-[#FFD700] text-[#FFD700] text-[9px] font-black uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-all active:scale-95 bg-black/20 backdrop-blur-md shadow-lg"
        >
          {/* Bracket label removed — plain text only per standing rule */}
          SKIP INITIATION
        </button>
      </div>

      {/* THE CANON: CENTERED LORE CONDUIT */}
      <div className="relative z-10 w-full max-w-3xl px-6 flex flex-col items-center">
        {/* Invisible Container to provide structural centering */}
        <div className="min-h-[240px] flex items-center justify-center text-center">
          <p className="text-white text-lg leading-relaxed uppercase tracking-[0.2em] font-black drop-shadow-[0_0_20px_rgba(0,0,0,0.8)] animate-lore-pulse"> {/* Mobile-only layout optimization: removed md breakpoint for font size */}
            {CANON[Math.min(step, CANON.length - 1)]}
          </p>
        </div>
      </div>

      <style>{`
        @keyframes lorePulse {
          0% { opacity: 0; filter: blur(15px); transform: scale(0.98); }
          15%, 85% { opacity: 1; filter: blur(0); transform: scale(1); }
          100% { opacity: 0; filter: blur(15px); transform: scale(1.02); }
        }
        @keyframes subtleZoom {
          0% { transform: scale(1); }
          100% { transform: scale(1.15); }
        }
        .animate-lore-pulse {
          animation: lorePulse 12s infinite cubic-bezier(0.4, 0, 0.2, 1);
        }
        .animate-subtle-zoom {
          animation: subtleZoom 120s linear infinite alternate;
        }
      `}</style>
    </div>
  );
};

export default Splash;