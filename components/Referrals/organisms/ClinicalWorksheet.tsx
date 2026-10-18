import React from 'react';
import { JOURNAL_SECTIONS } from '../../../constants/ClinicalWorksheetData';

const ClinicalWorksheet: React.FC = () => {
  return (
    <div className="flex flex-col gap-4 pb-8 px-4 font-sans">
      {/* Map journal sections to chapter cards in sequential order */}
      {JOURNAL_SECTIONS.map((section) => (
        <div
          key={section.id}
          className="bg-[#1a1a1a] border border-white/10 rounded-lg p-6 flex flex-col gap-4"
        >
          {/* Section title: fire orange, uppercase, bold for visual hierarchy */}
          <h3 className="text-[#FF5E00] font-black uppercase tracking-wide text-base">
            {section.title}
          </h3>

          {/* Prose body: readable weight and line-height for scannability */}
          {/* text-white/80 for contrast without harsh white, 16px base for mobile readability */}
          <p className="text-white/80 text-base leading-relaxed whitespace-pre-wrap font-sans">
            {section.body}
          </p>
        </div>
      ))}

      {/* GEMBOT BRIEFING CARD */}
      <div className="bg-[#21222C]/70 backdrop-blur-md p-6 border border-white/10 shadow-[0_0_20px_rgba(255,214,0,0.05)] rounded-[12px]">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-3 h-3 bg-[#FFD600] animate-pulse rounded-full shadow-[0_0_10px_#FFD600]" />
          <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-[0.4em] italic font-sans">Gembot: The Summit Algorithm</span>
        </div>
        <p className="text-[11px] text-white/80 italic leading-relaxed font-sans">
          Your multiplier is not a reward. It is a calculation. Three engines feed it — your daily streak, your referral network, and your crew's collective output. The machine runs all three through the Summit Algorithm every time you bank coins and applies the result to your arrears. You do not need to do anything. You need to show up, recruit, and dock. The math handles the rest.
        </p>
      </div>
    </div>
  );
};

export default ClinicalWorksheet;