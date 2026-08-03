import React from 'react';
import { useBrain } from '../../../logic/brainfile';

/**
 * STICKER_FORGE - THE GUERRILLA WEAPON
 * Architecture: Optimized for physical spooling via window.print().
 * Physics: @media print isolation for ink efficiency.
 */
const StickerForge: React.FC = () => {
  const { acolyte } = useBrain();
  const eternalId = acolyte?.referral_code || "-------";
  const adLink = `adforge.win/join?ref=${eternalId}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-6 font-mono">
      {/* 1. THE PRINTABLE STICKER CARD */}
      <div id="guerrilla-sticker" className="bg-black border-[4px] border-[#D32F2F] p-6 flex flex-col items-center text-center shadow-2xl relative rounded-[4px] overflow-hidden group print:m-0 print:border-black print:shadow-none print:w-full">
        
        <h2 className="text-base font-black text-[#FFD600] uppercase tracking-normal mb-6 mt-4 print:text-black italic">
          ADFORGE RECRUITMENT AD
        </h2>

        {/* Currency Denomination Alignment (1,000 Coins = $1.00 USD, 5,000 Coin Payout Minimum) */}
        <p className="text-white font-black text-lg uppercase mb-8 italic max-w-xl leading-relaxed print:text-black">
          "WE BOTH GET PAID: 1,000 COIN BONUS WHEN YOU EARN YOUR FIRST 5,000 COINS."
        </p>

        {/* QR ENGINE BLOCK (SVG SOLDER) */}
        <div className="w-64 h-64 bg-white p-6 mb-8 rounded-[4px] shadow-[0_0_50px_rgba(255,255,255,0.1)] transition-transform group-hover:scale-105 duration-500 flex items-center justify-center print:border-4 print:border-black">
          <svg viewBox="0 0 100 100" className="w-full h-full text-black">
            <rect x="0" y="0" width="30" height="30" fill="currentColor" />
            <rect x="5" y="5" width="20" height="20" fill="white" />
            <rect x="10" y="10" width="10" height="10" fill="currentColor" />
            
            <rect x="70" y="0" width="30" height="30" fill="currentColor" />
            <rect x="75" y="5" width="20" height="20" fill="white" />
            <rect x="80" y="10" width="10" height="10" fill="currentColor" />
            
            <rect x="0" y="70" width="30" height="30" fill="currentColor" />
            <rect x="5" y="75" width="20" height="20" fill="white" />
            <rect x="10" y="80" width="10" height="10" fill="currentColor" />
            
            <path d="M40 0h5v5h-5zM55 0h10v5h-10zM40 15h5v10h-5zM55 20h5v5h-5zM35 35h5v5h-5zM45 40h10v5h-10zM60 35h5v5h-5zM35 50h5v5h-5zM50 55h15v5h-15zM75 50h5v10h-5zM90 40h5v5h-5zM40 70h5v5h-5zM55 75h10v5h-10zM80 80h5v5h-5zM90 90h10v10h-10z" fill="currentColor" />
          </svg>
        </div>

        <div className="flex flex-col gap-2 mb-10">
          <span className="text-[#FFD600] text-sm font-black tracking-widest uppercase print:text-black">{adLink}</span>
          <p className="text-[#FAFAFA] text-[11px] font-black uppercase tracking-[0.1em] font-mono print:text-black">
            EARN, RAFFLE, WIN, REPEAT
          </p>
        </div>

        <button 
          onClick={handlePrint}
          className="no-print bg-[#D32F2F] hover:bg-[#FF0000] text-white font-black uppercase text-xs tracking-[0.2em] py-3 px-6 transition-all active:scale-95 rounded-[8px] shadow-2xl border-b-8 border-red-900"
        >
          PRINT STICKER AD
        </button>
      </div>

      {/* 2. THE GEMBOT INSTRUCTION CARD */}
      <div className="p-6 border border-white/5 bg-[#21222C]/40 rounded-[12px] shadow-inner flex flex-col gap-6 no-print">
        <div className="flex items-center gap-4">
          <div className="w-2 h-2 rounded-full bg-[#FFD600] animate-pulse shadow-[0_0_10px_#FFD600]" />
          <span className="text-[11px] font-black text-[#FFD600] uppercase tracking-[0.5em] italic">GEMBOT INTEL: GUERRILLA DISTRIBUTION</span>
        </div>
        <p className="text-[11px] text-white/50 font-mono uppercase leading-loose tracking-[0.1em] italic text-center max-w-2xl mx-auto font-bold">
          "ADFORGE IS A HUMAN PRODUCTION CO-OP. YOUR RECRUITMENT AD IS YOUR CONTRIBUTION TO THE PLATFORM'S STABILITY. MAINTAIN THE INTEGRITY OF THE NETWORK. RECRUIT. REAP. REPEAT."
        </p>
      </div>

      {/* PRINT PHYSICS STYLE BLOCK */}
      <style>{`
        @media print {
          body, html { 
            background: #FFFFFF !important; 
            color: #000000 !important; 
            height: auto !important;
            overflow: visible !important;
          }
          #root { background: #FFF !important; }
          .no-print, header, nav, .room-header { display: none !important; }
          #guerrilla-sticker { 
            border: 10px solid #000 !important; 
            background: #FFF !important; 
            color: #000 !important;
            box-shadow: none !important;
            position: absolute !important;
            top: 50% !important;
            left: 50% !important;
            transform: translate(-50%, -50%) scale(1.1) !important;
            width: 85% !important;
            margin: auto !important;
          }
          #guerrilla-sticker * { color: #000 !important; border-color: #000 !important; }
        }
      `}</style>
    </div>
  );
};

export default StickerForge;