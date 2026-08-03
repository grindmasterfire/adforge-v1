import React, { useState, useMemo } from 'react';
import { AcolyteData, ViewState } from '../../types';
import { useBrain } from '../../logic/brainfile';
import ForgeIdentity from './ForgeIdentity';
import ForgeVisuals from './ForgeVisuals';

interface CrewForgeProps {
  acolyte: AcolyteData | null;
  onForge: (data: ForgeData) => Promise<void>;
  onCancel: () => void;
}

export interface ForgeData {
  name: string;
  motto: string;
  manifesto: string;
  emblem: string;
  hue1: string;
  hue2: string;
}

/**
 * CREW_FORGE - THE SOVEREIGN FORGE
 * Wizard-based creation flow with Architect overrides and clinical progression.
 */
const CrewForge: React.FC<CrewForgeProps> = ({ acolyte, onForge, onCancel }) => {
  const [step, setStep] = useState<'IDENTITY' | 'VISUALS'>('IDENTITY');
  const [isIgniting, setIsIgniting] = useState(false);
  const [forgeData, setForgeData] = useState<ForgeData>({
    name: '',
    motto: '',
    manifesto: '',
    emblem: '  /\\  \n /  \\ \n/____\\',
    hue1: '#39FF14', // High-viz green default
    hue2: '#FF00FF'  // Cyber purple default
  });

  const { setView } = useBrain();
  const isArchitect = !!acolyte?.isArchitect;

  const requiredPower = useMemo(() => {
    const totalForged = acolyte?.crews_forged_total || 0;
    return 20000 + (totalForged * 5000);
  }, [acolyte?.crews_forged_total]);

  const hasPower = isArchitect || (acolyte?.power || 0) >= requiredPower;

  const handleIgnite = async () => {
    if (!forgeData.name.trim() || isIgniting) return;
    setIsIgniting(true);
    try {
      await onForge(forgeData);
    } finally {
      setIsIgniting(false);
    }
  };

  // NAVIGATION OVERRIDE: Architect bypass for testing/auditing
  const isStep2Locked = !isArchitect && !forgeData.name.trim();

  // POWER GATE: HUMAN TONGUE
  if (!hasPower) {
    return (
      <div className="flex flex-col items-center justify-center p-5 bg-black/85 border-2 border-[#D32F2F] rounded-[12px] text-center gap-4 shadow-[0_0_50px_rgba(211,47,47,0.25)] font-mono animate-in zoom-in-95 duration-500 w-full max-w-sm mx-auto">
        <span className="text-4xl animate-pulse">🔒</span>
        <h3 className="text-xl font-black text-[#D32F2F] uppercase tracking-widest">REQUIREMENT NOT MET</h3>
        <div className="flex flex-col gap-2 w-full">
          <p className="text-white/40 text-[9px] uppercase tracking-widest font-mono">LEADERSHIP REQUIRES A {requiredPower.toLocaleString()} POWER THRESHOLD.</p>
          <div className="bg-white/5 p-2 px-4 border border-white/10 rounded">
            <p className="text-lg font-black text-white font-mono">{acolyte?.power?.toLocaleString()} / {requiredPower.toLocaleString()} P</p>
          </div>
          <p className="text-[8px] text-[#FF5E00] uppercase font-black font-mono">NO COINS WILL BE DEDUCTED.</p>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 pt-4 w-full">
          <p className="text-[9px] text-white/50 uppercase tracking-wider leading-relaxed">
            ACQUIRE PRODUCTION POWER BY COMPLETING HIGH-YIELD CHECKS OR REPLICATING DRUM ROTATIONS.
          </p>
          <div className="flex flex-col gap-2 w-full">
            <button 
              onClick={() => setView(ViewState.OFFERWALL)}
              className="bg-[#FFD700] text-black hover:bg-white py-2.5 rounded-[8px] font-black uppercase text-[9px] tracking-widest transition-all shadow-md active:scale-95"
            >
              EARN POWER IN OFFERWALL
            </button>
            <button 
              onClick={() => setView(ViewState.BREADLOOP)}
              className="bg-[#FF5E00] text-white hover:bg-orange-600 py-2.5 rounded-[8px] font-black uppercase text-[9px] tracking-widest transition-all shadow-md active:scale-95"
            >
              MULTIPLY POWER IN BREADLOOP
            </button>
          </div>
        </div>

        <button 
          onClick={onCancel}
          className="bg-white/5 border border-white/20 text-white px-8 py-2.5 rounded-[8px] font-black uppercase text-[9px] tracking-widest hover:bg-white/10 transition-all font-mono"
        >
          RETURN
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 font-mono pb-2 w-full h-full flex-1">
      {/* HEADER: HUMAN NAV */}
      <div className="bg-[#16161E] border border-white/5 p-4 rounded-[8px] shadow-2xl flex flex-col gap-3 items-stretch">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-black text-white uppercase tracking-widest font-mono italic">SOVEREIGN FORGE</h3>
          <span className="text-[9px] text-white/30 uppercase font-black tracking-widest font-mono">
            STAGE: {step === 'IDENTITY' ? '1. INITIAL IDENTITY' : '2. VISUAL LAB'}
          </span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setStep('IDENTITY')}
            className={`flex-1 py-2.5 rounded-[6px] text-[9px] font-black uppercase tracking-widest transition-all font-mono ${step === 'IDENTITY' ? 'bg-white text-black shadow-lg' : 'text-white/20 hover:text-white bg-white/5'}`}
          >
            1. IDENTITY
          </button>
          <button 
            onClick={() => setStep('VISUALS')}
            disabled={isStep2Locked}
            className={`flex-1 py-2.5 rounded-[6px] text-[9px] font-black uppercase tracking-widest transition-all font-mono ${step === 'VISUALS' ? 'bg-white text-black shadow-lg' : 'text-white/20 hover:text-white bg-white/5 disabled:opacity-5'}`}
          >
            2. VISUAL LAB
          </button>
        </div>
      </div>

      {/* STAGE CONTAINER */}
      <div className="bg-[#101014]/60 backdrop-blur-3xl border border-white/5 p-4 rounded-[8px] shadow-inner flex flex-col gap-4">
        {step === 'IDENTITY' ? (
          <>
            <ForgeIdentity 
              data={forgeData} 
              onChange={(updates) => setForgeData(prev => ({ ...prev, ...updates }))} 
            />
            <div className="flex justify-end pt-4 border-t border-white/5">
               <button 
                 onClick={() => setStep('VISUALS')}
                 disabled={isStep2Locked}
                 className="w-full bg-[#FF5E00] hover:bg-orange-600 text-white py-3 rounded-[8px] font-black uppercase text-[10px] tracking-widest transition-all shadow-md disabled:opacity-10 active:scale-95"
               >
                 CONTINUE TO VISUAL LAB
               </button>
            </div>
          </>
        ) : (
          <ForgeVisuals 
            data={forgeData} 
            onChange={(updates) => setForgeData(prev => ({ ...prev, ...updates }))} 
          />
        )}
      </div>

      {/* FINAL SEAL - Only visible in Step 2 to prevent early ignition */}
      {step === 'VISUALS' && (
        <div className="flex flex-col gap-3 bg-black/40 border border-white/5 p-4 rounded-[8px] animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center bg-white/5 p-2 px-3 border border-white/5 rounded">
            <span className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest font-mono">PRODUCTION REQUIREMENT</span>
            <span className="text-sm font-black text-white font-mono">{requiredPower.toLocaleString()} POWER</span>
          </div>
          <div className="flex flex-col gap-2">
            <button 
              onClick={handleIgnite}
              disabled={!forgeData.name.trim() || isIgniting}
              className="w-full bg-white hover:bg-white/90 text-black py-3 rounded-[8px] font-black uppercase text-[10px] tracking-wider transition-all shadow-md active:scale-95 disabled:grayscale font-mono"
            >
              {isIgniting ? 'TRANSMITTING...' : 'START CREW'}
            </button>
            <button 
              onClick={() => setStep('IDENTITY')}
              className="w-full bg-white/5 border border-white/10 hover:bg-white/10 text-white/60 py-2.5 rounded-[8px] font-black uppercase text-[9px] tracking-widest transition-all font-mono"
            >
              RE-SOLDER IDENTITY
            </button>
          </div>
        </div>
      )}

      <p className="mt-auto text-center text-[9px] text-white/20 uppercase tracking-[0.4em] italic font-mono leading-relaxed pt-6">
        "SOVEREIGNTY IS EARNED THROUGH PRODUCTION. NO COINS WILL BE DEDUCTED FROM YOUR BALANCE."
      </p>
    </div>
  );
};

export default CrewForge;