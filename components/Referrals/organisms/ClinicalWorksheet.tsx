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
    </div>
  );
};

export default ClinicalWorksheet;