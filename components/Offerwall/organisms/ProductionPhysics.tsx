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
        "Offerwall rewards are fixed base payouts. They land in escrow first and bank only after the sponsor pays AdForge — that protects everyone from clawbacks. When they bank, your daily multiplier (ritual streak, crew mass and referral network) adds its bonus, and the base coins become your Power. The bonus is never Power. Platform economics run on the 90/10 split."
      </p>
    </div>
  );
};

export default ProductionPhysics;