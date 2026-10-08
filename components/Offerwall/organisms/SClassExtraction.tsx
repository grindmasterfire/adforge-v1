import React from 'react';

interface SClassMatrix {
  id: string;
  name: string;
  fillRate: string;
  nodes: number;
  uptime: string;
  hasOfferwall: boolean;
  iframe_url: string;
}

/**
 * S_CLASS_SPONSORS
 * Solder: AdMob from Google (Bread and Butter).
 * Updated: Single-column layout and gap-4 for compact layout. Sprint 14.
 */
const SClassExtraction: React.FC = () => {
  const sClassMatrices: SClassMatrix[] = [
    // hasOfferwall: false until real SDK embed URLs are provisioned — placeholder URLs must not reach users
    { id: 'SDK-S1', name: 'APPLOVIN MAX EXTRACTION', fillRate: '99.5%', nodes: 8850, uptime: '100%', hasOfferwall: false, iframe_url: '' },
    { id: 'SDK-X1', name: 'UNITY EXTRACTION MATRIX', fillRate: '98.4%', nodes: 1402, uptime: '99.9%', hasOfferwall: false, iframe_url: '' },
    { id: 'SDK-X2', name: 'CHARTBOOST CORE', fillRate: '96.2%', nodes: 2045, uptime: '99.8%', hasOfferwall: false, iframe_url: '' },
  ];

  return (
    <section className="flex flex-col gap-8 font-mono">
      <div className="flex items-center gap-4 px-2 border-l-4 border-[#FFD600]">
        <h4 className="text-[16px] font-black uppercase tracking-[0.5em] text-[#FFD600] italic">S-CLASS SPONSORS</h4>
      </div>
      
      <div className="grid grid-cols-1 gap-4"> {/* Enforced pure single column and tighter gap - Sprint 14 */}
        {sClassMatrices.map((matrix) => (
          <div key={matrix.id} className="bg-[#16161E]/95 border border-[#D32F2F] p-3 rounded-[12px] shadow-2xl flex flex-col gap-3 relative overflow-hidden group"> {/* Compact padding and gap */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.01] to-transparent bg-[length:100%_2px] pointer-events-none z-0"></div>
            
            <div className="flex justify-between items-start z-10">
              <div className="flex flex-col">
                <span className="text-[9px] text-white/20 uppercase font-black tracking-widest mb-1">{matrix.id}</span>
                <h3 className="text-xl font-black text-white uppercase tracking-wider group-hover:text-[#FFD600] transition-colors">{matrix.name}</h3>
              </div>
              {matrix.hasOfferwall && (
                <button 
                  onClick={(e) => { e.stopPropagation(); window.open(matrix.iframe_url, '_blank'); }}
                  className="bg-[#FFD600] text-black px-8 py-3 font-black text-[11px] uppercase tracking-widest rounded-[4px] hover:bg-[#FFF200] transition-all shadow-[0_4px_15px_rgba(255,214,0,0.3)] active:scale-95 border-b-4 border-black/20"
                >
                  GO TO OFFER
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default SClassExtraction;