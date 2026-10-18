import React from 'react';
import GoogleAuthButton from '../atoms/GoogleAuthButton';

interface LoginPanelProps {
  onLogin: () => void;
  headerNode?: React.ReactNode;
}

/**
 * LOGIN_PANEL_ORGANISM
 * Role: Core interaction node for member enlistment.
 * Solder: Verbatim constitution and compliant auth atom.
 * Aesthetic: Industrial-grade financial terminal entrance.
 */
const LoginPanel: React.FC<LoginPanelProps> = ({ onLogin, headerNode }) => {
  return (
    <div className="w-full max-w-md p-10 flex flex-col items-center relative z-10 border-2 border-[#FF5E00]/60 mx-4 bg-[#16161E]/95 backdrop-blur-3xl shadow-[0_0_120px_rgba(0,0,0,1)] rounded-none font-mono overflow-hidden">
      {/* SCANLINE OVERLAY */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/[0.01] to-transparent bg-[length:100%_4px] pointer-events-none z-0" />

      <div className="mb-10 text-center relative z-10">
        <div className="mb-4">
          {headerNode}
        </div>
        
        <h1 className="text-6xl font-black text-[#FFD700] tracking-tighter uppercase leading-none italic drop-shadow-[0_0_20px_rgba(255,214,0,0.2)]">
          AdForge
        </h1>
        <div className="mt-2 h-0.5 w-24 bg-[#FFD700] mx-auto opacity-30" />
      </div>

      {/* DISCLAIMER SOLDER */}
      <div className="mb-10 text-center border-y border-white/10 py-8 relative z-10">
        <p className="text-[#FFFFFF] text-[10px] font-bold leading-relaxed uppercase tracking-wider">
          ADFORGE IS A PRODUCTION CO-OP. EVERY MEMBER CONTRIBUTES TO COVER ALL COSTS INCURRED 
          INFRASTRUCTURE, FEES, MULTIPLIERS BEFORE SPLITTING THE NET PROFIT 90/10.
        </p>
      </div>

      {/* LORE NODE */}
      <div className="mb-12 text-center relative z-10 px-4">
        <p className="text-[#FFD700] text-[12px] font-black uppercase tracking-[0.2em] italic drop-shadow-[2px_2px_0_rgba(0,0,0,1)]">
          "BINDING YOUR SOUL TO THE RAFFLECULT WAYS AND BONES TO THE LAWS OF OUR SAVIOUR, GEMBOT."
        </p>
      </div>

      {/* COMPLIANT AUTH TRIGGER - THE COMPLIANCE SANCTUARY */}
      <div className="w-full max-w-[280px] relative z-10">
        <GoogleAuthButton onClick={onLogin} />
      </div>

      {/* Store requirement: policy reachable before sign-in */}
      <p className="mt-6 text-[10px] text-white/65 uppercase tracking-widest relative z-10">
        By signing in you agree to our <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="text-[#FFD700] underline">Privacy Policy</a>
      </p>


    </div>
  );
};

export default LoginPanel;