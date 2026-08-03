import React from 'react';
import { useBrain } from '../logic/brainfile';
import { loginWithGoogle } from '../logic/firebase';
import { ViewState } from '../types';
import ArchitectOverride from './Login/organisms/ArchitectOverride';

/**
 * LOGIN_TERMINAL
 * Entrance node for the AdForge co-op.
 * Includes sovereign bypass for authorized Architects.
 */
const Login: React.FC = () => {
  const { setView } = useBrain();

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
      setView(ViewState.MAINNAV);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center relative overflow-hidden font-sans">
      {/* MOTIF LAYER */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-80 scale-110 blur-sm"
        style={{ backgroundImage: "url('/assets/raffle_cult_motif.png')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#800000] via-black/40 to-black/80 z-0"></div>

      {/* CORE LOGIN PANEL */}
      <div className="login-panel w-full max-w-md p-10 flex flex-col items-center relative z-10 border-2 border-[#FF5E00]/60 mx-4 bg-[#16161E]/95 backdrop-blur-3xl shadow-[0_0_100px_rgba(0,0,0,1)] rounded-none">
        <div className="mb-10 text-center">
          {/* SOVEREIGN BYPASS NODE */}
          <ArchitectOverride />
          
          <h1 className="text-5xl font-black text-[#FFD700] tracking-tighter uppercase leading-none italic">AdForge</h1>
        </div>

        <div className="mb-8 text-center border-b border-white/10 pb-8">
          <p className="text-[#FFFFFF] text-[10px] font-bold font-mono leading-relaxed uppercase tracking-wider">
            ADFORGE IS A PRODUCTION CO-OP. EVERY MEMBER CONTRIBUTES TO COVER ALL COSTS INCURRED 
            INFRASTRUCTURE, FEES, MULTIPLIERS BEFORE SPLITTING THE NET PROFIT 90/10.
          </p>
        </div>

        <div className="mb-12 text-center">
          <p className="text-[#FFD700] text-[12px] font-black uppercase tracking-[0.2em] italic drop-shadow-[2px_2px_0_rgba(0,0,0,1)]">
            "BINDING YOUR SOUL TO THE RAFFLECULT WAYS AND BONES TO THE LAWS OF OUR SAVIOUR, GEMBOT."
          </p>
        </div>

        <button 
          onClick={handleLogin}
          className="w-full bg-white hover:bg-[#FFFF00] text-black font-black py-5 px-8 rounded-none text-xs uppercase tracking-[0.4em] transition-all duration-300 shadow-[0_10px_40px_rgba(0,0,0,0.5)] active:scale-95 flex items-center justify-center gap-4 border-b-4 border-gray-300"
        >
          CONTINUE WITH GOOGLE
        </button>
      </div>

      {/* FOOTER METADATA */}
      <div className="absolute bottom-4 opacity-10 flex gap-10">
        <span className="text-[7px] text-white font-black tracking-[1em] uppercase">ADFORGE_V1.3</span>
        <span className="text-[7px] text-white font-black tracking-[1em] uppercase">SYSTEM_STABLE</span>
      </div>
    </div>
  );
};

export default Login;