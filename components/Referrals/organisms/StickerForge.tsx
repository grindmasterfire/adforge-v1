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
      .catch(() => { /* QR generation failure handled by UI — qrDataUrl stays empty, buttons disabled */ });
  }, [qrLink]);

  const handlePrint = () => {
    if (!qrDataUrl) return;
    // Open isolated print window — avoids React app shell CSS interference
    const printWindow = window.open('', '', 'height=800,width=600');
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>AdForge Referral Sticker</title>
        <style>
          body { font-family: monospace; background: white; color: black; margin: 40px; text-align: center; }
          p { font-size: 16px; font-weight: 900; text-transform: uppercase; font-style: italic; margin-bottom: 24px; }
          img { width: 200px; height: 200px; display: block; margin: 0 auto 24px; }
          .link { font-size: 12px; font-weight: 900; letter-spacing: 0.2em; text-transform: uppercase; margin-bottom: 8px; }
          .tagline { font-size: 10px; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; }
          .border { border: 8px solid black; padding: 32px; display: inline-block; width: 80%; }
        </style>
      </head>
      <body>
        <div class="border">
          <p>EARN FREE COINS WATCHING ADS. CASH OUT AT $5. WE EACH GET 1,000 COINS WHEN YOU DO.</p>
          <img src="${qrDataUrl}" alt="AdForge referral QR code" />
          <div class="link">${adLink}</div>
          <div class="tagline">EARN, RAFFLE, WIN, REPEAT</div>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    // setTimeout releases main thread before print dialog opens — prevents app freeze on cancel
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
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
        

        {/* Currency Denomination Alignment (1,000 Coins = $1.00 USD, 5,000 Coin Payout Minimum) */}
        <p className="text-white font-black text-lg uppercase mb-8 italic max-w-xl leading-relaxed print:text-black">
          EARN FREE COINS WATCHING ADS. CASH OUT AT $5. WE EACH GET 1,000 COINS WHEN YOU DO.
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
            PRINT STICKER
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
            position: relative !important;
            top: auto !important;
            left: auto !important;
            transform: none !important;
            width: 100% !important;
            margin: 0 !important;
          }
          #guerrilla-sticker * { color: #000 !important; border-color: #000 !important; }
        }
      `}</style>
    </div>
  );
};

export default StickerForge;