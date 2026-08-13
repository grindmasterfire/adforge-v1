import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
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
  // Scheme prepended for the QR payload only — displayed adLink text stays scheme-less
  // to match the format used elsewhere (RecruitmentHub.tsx's copy-link display).
  const qrLink = `https://adforge.win/join?ref=${eternalId}`;

  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    QRCode.toDataURL(qrLink, { width: 512, margin: 1 })
      .then(setQrDataUrl)
      .catch((err) => console.error('[STICKER_FORGE] QR generation failed:', err));
  }, [qrLink]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `adforge-referral-${eternalId}.png`;
    a.click();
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
          "WE BOTH GET PAID: 1,000 COINS AFTER YOUR FIRST CASHOUT."
        </p>

        {/* QR ENGINE BLOCK — real QR, encodes qrLink (https:// scheme) */}
        <div className="w-64 h-64 bg-white p-6 mb-8 rounded-[4px] shadow-[0_0_50px_rgba(255,255,255,0.1)] transition-transform group-hover:scale-105 duration-500 flex items-center justify-center print:border-4 print:border-black">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="AdForge referral QR code" className="w-full h-full" />
          ) : (
            <div className="w-full h-full animate-pulse bg-black/10" />
          )}
        </div>

        <div className="flex flex-col gap-2 mb-10">
          <span className="text-[#FFD600] text-sm font-black tracking-widest uppercase print:text-black">{adLink}</span>
          <p className="text-[#FAFAFA] text-[11px] font-black uppercase tracking-[0.1em] font-mono print:text-black">
            EARN, RAFFLE, WIN, REPEAT
          </p>
        </div>

        <div className="no-print flex gap-4">
          <button
            onClick={handlePrint}
            className="bg-[#D32F2F] hover:bg-[#FF0000] text-white font-black uppercase text-xs tracking-[0.2em] py-3 px-6 transition-all active:scale-95 rounded-[8px] shadow-2xl border-b-8 border-red-900"
          >
            PRINT STICKER AD
          </button>
          <button
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="bg-[#FFD600] hover:bg-white text-black font-black uppercase text-xs tracking-[0.2em] py-3 px-6 transition-all active:scale-95 rounded-[8px] shadow-2xl border-b-8 border-[#B8860B] disabled:opacity-30"
          >
            DOWNLOAD QR (PNG)
          </button>
        </div>
      </div>

      {/* 2. THE GEMBOT INSTRUCTION CARD */}
      <div className="p-6 border border-white/5 bg-[#21222C]/40 rounded-[12px] shadow-inner flex flex-col gap-6 no-print">
        <div className="flex items-center gap-4">
          <div className="w-2 h-2 rounded-full bg-[#FFD600] animate-pulse shadow-[0_0_10px_#FFD600]" />
          {/* Gembot card: Recruitment Control — directional copy explaining the room's purpose */}
          <span className="text-[11px] font-black text-[#FFD600] uppercase tracking-[0.5em] italic">Gembot: Recruitment Control</span>
        </div>
        <p className="text-[11px] text-white/50 font-mono uppercase leading-loose tracking-[0.1em] italic text-center max-w-2xl mx-auto font-bold">
          "This room is your expansion terminal. Your referral link is permanent — it never changes and every signup through it is recorded to your network forever. Share it everywhere: in a text, an email, a post, a sticker on a telephone pole. The QR code below encodes the same link for physical distribution. When someone joins through your link and cashes out for the first time, you both receive 1,000 coins automatically — no action required. The larger your network grows, the higher your Referral Coefficient climbs, and the closer you get to the Sky Limit. This is the only engine that works while you sleep."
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