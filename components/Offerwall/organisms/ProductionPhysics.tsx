import React from 'react';

const ProductionPhysics: React.FC = () => {
  return (
    <div className="p-4 border-2 border-[#D32F2F] bg-[#16161E]/95 rounded-[12px] shadow-2xl relative overflow-hidden group">
      {/* SCANLINE */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-red-500/[0.02] to-transparent bg-[length:100%_4px] pointer-events-none" />
      
      <div className="flex items-center gap-5 mb-4 relative z-10">
        <h5 className="text-[14px] font-black uppercase tracking-[0.6em] text-[#FFD600] italic">The Physics of Production</h5>
      </div>
      
      <p className="text-[11px] text-[#FAFAFA]/70 font-mono uppercase leading-loose tracking-[0.1em] italic relative z-10">
        "Offerwall rewards and Milestones are fixed base payouts. Your daily multiplier—driven by your ritual consistency, crew mass, and recruitment coefficient—is applied strictly to banked coins during ledger settlement. Base production is the foundation; the multiplier is your bonus for spectral mastery and unit loyalty. All yields are subject to the 90/10 platform cleave architecture."
      </p>
    </div>
  );
};

export default ProductionPhysics;