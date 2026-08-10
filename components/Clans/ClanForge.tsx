import React, { useState } from 'react';
import { useBrain } from '../../logic/brainfile';
import { ColorSet } from './ColorSet';

interface ClanForgeData { name: string; motto: string; manifesto: string; sigil: string; hue1: string; hue2: string; }

/**
 * @docblock
 * CLAN_FORGE - THE FEDERATION FORGE
 * Base Stake: 50,000 P. Escalation: +10,000 P per clan forged.
 * Architect Audit: Bypasses validation protocols.
 * Purged "POWER" jargon per Unit 11.4.
 */
const ClanForge: React.FC = () => {
  const { acolyte, forgeNewClan } = useBrain();
  const [step, setStep] = useState<'IDENTITY' | 'VISUALS'>('IDENTITY');
  const [isIgniting, setIsIgniting] = useState(false);
  const [forgeError, setForgeError] = useState<string | null>(null);
  
  const isArchitect = !!acolyte?.isArchitect;
  const clansForged = acolyte?.clans_forged_total || 0; 
  const forgeThreshold = 50000 + (clansForged * 10000);
  const hasPower = (acolyte?.power || 0) >= forgeThreshold || isArchitect;
  const isFounder = acolyte?.role === 'Founder' || isArchitect;

  const [forgeData, setForgeData] = useState<ClanForgeData>({ name: '', motto: '', manifesto: '', sigil: '  /\\  \n /  \\ \n/____\\', hue1: '#FFD600', hue2: '#D32F2F' });

  /**
   * @docblock
   * handleIgnite
   * Handles calling the centralized forgeNewClan action from high-tier state engines.
   */
  const handleIgnite = async () => {
    if (!forgeData.name.trim() || isIgniting) return;
    if (!acolyte?.uid) return;

    setIsIgniting(true);
    setForgeError(null);
    try {
      await forgeNewClan(forgeData.name.trim());
      setIsIgniting(false);
    } catch (error: any) {
      console.error("[CLAN_FORGE_ERROR]", error);
      setIsIgniting(false);
      const msg = error?.message || 'AN UNEXPECTED ERROR OCCURRED';
      if (msg.includes('CLAN_FORGE_BLOCKED') || msg.includes('INSUFFICIENT_POWER')) {
        setForgeError(msg);
      } else {
        setForgeError(`CLAN FORGE ERROR: ${msg.toUpperCase()}`);
      }
    }
  };

  if (!hasPower) {
    return (
      <div className="bg-black/80 border-2 border-[#D32F2F] p-6 rounded-[8px] text-center font-mono flex flex-col items-center gap-6 shadow-2xl animate-in zoom-in-95 duration-500">
        <span className="text-6xl animate-pulse">🔒</span>
        <h2 className="text-xl font-black text-[#D32F2F] uppercase tracking-widest">FORGE LOCKED</h2>
        <div className="flex flex-col gap-3 w-full">
          <p className="text-white/40 uppercase text-[9px] tracking-widest leading-relaxed">
            LEADERSHIP REQUIRES A <span className="text-white font-black">{forgeThreshold.toLocaleString()} STAKE LEVEL</span> THRESHOLD.
          </p>
          <div className="bg-white/5 p-3 border border-white/10 rounded-[6px]">
            <p className="text-lg font-black text-white">{acolyte?.power?.toLocaleString()} / {forgeThreshold.toLocaleString()} P</p>
          </div>
          <p className="text-[9px] text-[#FF5E00] font-black uppercase">NO COINS WILL BE DEDUCTED FROM YOUR BALANCE.</p>
        </div>
      </div>
    );
  }

  if (!isFounder) {
    return (
      <div className="bg-black/80 border-2 border-[#FF6D00] p-6 rounded-[8px] text-center font-mono flex flex-col items-center gap-6 shadow-2xl animate-in zoom-in-95 duration-500">
        <span className="text-6xl animate-pulse">👑</span>
        <h2 className="text-xl font-black text-[#FF6D00] uppercase tracking-widest">FOUNDER REQUIRED</h2>
        <div className="flex flex-col gap-3 w-full">
          <p className="text-white/40 uppercase text-[9px] tracking-widest leading-relaxed">
            ONLY AN ACTIVE <span className="text-white font-black">CREW FOUNDER</span> HAS THE AUTHORIZATION TO FORGE A CLAN.
          </p>
          <div className="bg-white/5 p-3 border border-white/10 rounded-[6px]">
            <p className="text-sm font-black text-white/80">CURRENT STATUS: {acolyte?.role?.toUpperCase() || 'UNKNOWN'}</p>
          </div>
          <p className="text-[9px] text-[#FFD600] font-black uppercase">YOU MUST BE A CREW FOUNDER TO INITIATE FEDERATION FORGES.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 font-mono pb-4">
      {/* HEADER WIZARD */}
      <div className="flex flex-col gap-3 bg-[#16161E] border border-white/10 p-4 rounded-[8px] shadow-xl">
        <div className="flex flex-col gap-1 text-center">
          <h3 className="text-lg font-black text-white uppercase tracking-wider italic">FEDERATION FORGE</h3>
          <span className="text-[8px] text-white/30 uppercase font-black tracking-widest">
            STAGE: {step === 'IDENTITY' ? '1. INITIAL IDENTITY' : '2. VISUAL LAB'}
          </span>
        </div>
        <div className="flex gap-2 w-full">
          <button 
            onClick={() => setStep('IDENTITY')} 
            className={`flex-1 py-2 rounded-[4px] text-[9px] font-black uppercase tracking-widest transition-all ${step === 'IDENTITY' ? 'bg-white text-black shadow-md' : 'text-white/40 bg-white/5 hover:text-white'}`}
          >
            1. IDENTITY
          </button>
          <button 
            onClick={() => setStep('VISUALS')} 
            disabled={!isArchitect && !forgeData.name.trim()} 
            className={`flex-1 py-2 rounded-[4px] text-[9px] font-black uppercase tracking-widest transition-all ${step === 'VISUALS' ? 'bg-white text-black shadow-md' : 'text-white/40 bg-white/5 hover:text-white disabled:opacity-20'}`}
          >
            2. VISUAL LAB
          </button>
          {isArchitect && (
            <button 
              onClick={() => setStep(step === 'IDENTITY' ? 'VISUALS' : 'IDENTITY')} 
              className="px-3 py-2 rounded-[4px] bg-[#D32F2F] text-white text-[8px] font-black uppercase tracking-widest hover:bg-red-600 transition-all shadow-md animate-pulse"
            >
              FORCE AUDIT
            </button>
          )}
        </div>
      </div>

      <div className="bg-[#101014]/60 backdrop-blur-3xl border border-white/5 p-4 rounded-[8px] shadow-inner min-h-[350px]">
        {step === 'IDENTITY' ? (
          <div className="flex flex-col gap-4 animate-in fade-in duration-500">
            <div className="flex flex-col gap-2">
              <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">CLAN DESIGNATION</label>
              <input 
                value={forgeData.name} 
                onChange={e => setForgeData({...forgeData, name: e.target.value.toUpperCase().slice(0, 32)})} 
                className="bg-black border border-white/10 p-3.5 rounded-[8px] text-lg font-black text-white outline-none focus:border-white uppercase shadow-inner" 
                placeholder="ENTER NAME..." 
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">CLAN MOTTO</label>
              <input 
                value={forgeData.motto} 
                onChange={e => setForgeData({...forgeData, motto: e.target.value.toUpperCase().slice(0, 80)})} 
                className="bg-black/40 border border-white/10 p-3 rounded-[8px] text-xs text-white/60 outline-none focus:border-white shadow-inner uppercase italic" 
                placeholder="ENTER MOTTO..." 
              />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-end">
                <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">ALLIANCE CHARTER</label>
                <span className="text-[8px] text-white/20 font-black">{forgeData.manifesto.length} / 8000 CHARS</span>
              </div>
              <textarea 
                value={forgeData.manifesto} 
                onChange={e => setForgeData({...forgeData, manifesto: e.target.value.toUpperCase().slice(0, 8000)})} 
                className="bg-black/60 border border-white/10 p-4 rounded-[8px] text-xs text-white/60 outline-none focus:border-white min-h-[220px] resize-none uppercase leading-relaxed" 
                placeholder="DEFINE THE FEDERATION LAWS..." 
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6 animate-in fade-in duration-500">
            {/* Real responsive 375px non-scale card preview */}
            <div className="bg-[#16161E]/95 backdrop-blur-3xl border-2 rounded-[8px] p-4 shadow-2xl relative overflow-hidden flex items-center gap-4 min-h-[120px]" style={{ borderColor: forgeData.hue1, boxShadow: `inset 0 -10px 20px ${forgeData.hue2}22, 0 0 30px ${forgeData.hue1}11` }}>
              <div className="w-16 h-16 flex-shrink-0 relative flex items-center justify-center bg-black/60 rounded-[8px] border border-white/5 overflow-hidden">
                <pre className="text-[7px] leading-[0.85] font-black font-mono" style={{ color: forgeData.hue1 }}>{forgeData.sigil}</pre>
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                <h2 className="text-xl font-black uppercase tracking-tight truncate italic" style={{ color: forgeData.hue1 }}>{forgeData.name || (isArchitect ? 'ARCHITECT AUDIT NAME' : 'CLAN NAME')}</h2>
                {/* Copy pass: internal "NODES" identifier replaced with user-facing "Crews" */}
                <span className="text-[10px] font-black uppercase tracking-widest mt-1" style={{ color: forgeData.hue2 }}>Docked Crews: 450</span>
                <p className="text-white/40 text-[9px] italic line-clamp-2 mt-1 leading-relaxed">"{forgeData.motto || (isArchitect ? 'AUDIT MOTTO PLACEHOLDER' : 'NO MOTTO DEFINED')}"</p>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">ASCII SIGIL LAB</label>
                <textarea 
                  value={forgeData.sigil} 
                  onChange={e => setForgeData({...forgeData, sigil: e.target.value.slice(0, 400)})} 
                  className="bg-black border border-white/10 p-4 rounded-[8px] text-[8px] leading-[0.8] font-black h-[140px] resize-none font-mono outline-none focus:border-white shadow-inner" 
                  style={{ color: forgeData.hue1 }} 
                />
                <p className="text-[8px] text-white/20 uppercase italic">Space is clinical. Align for maximum fidelity.</p>
              </div>
              <div className="flex flex-col gap-4">
                 <ColorSet label="FEDERATION GLOW" hexValue={forgeData.hue1} onChange={(newHex) => setForgeData(prev => ({ ...prev, hue1: newHex }))} />
                 <ColorSet label="FEDERATION EMBER" hexValue={forgeData.hue2} onChange={(newHex) => setForgeData(prev => ({ ...prev, hue2: newHex }))} />
              </div>
            </div>
          </div>
        )}
      </div>

      {forgeError && (
        <div className="bg-[#D32F2F]/10 border border-[#D32F2F] p-4 rounded-[8px] text-center font-mono">
          <p className="text-xs font-black text-[#D32F2F] tracking-wider uppercase">⚠️ FORGE OPERATION FAILURE</p>
          <p className="text-white/60 text-[9px] uppercase font-bold tracking-widest mt-1">{forgeError}</p>
        </div>
      )}

      {/* FINAL SEAL NODES */}
      {step === 'VISUALS' && (
        <div className="flex flex-col gap-4 bg-black/40 border border-white/5 p-4 rounded-[8px] animate-in slide-in-from-bottom-4">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <span className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">STAKE REQUIREMENT</span>
            <span className="text-sm font-black text-white">{forgeThreshold.toLocaleString()} STAKE LEVEL</span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setStep('IDENTITY')} 
              className="flex-1 py-3 text-white/40 hover:text-white bg-white/5 rounded-[8px] font-black uppercase text-[9px] tracking-wider"
            >
              RE-SOLDER IDENTITY
            </button>
            <button 
              onClick={handleIgnite} 
              disabled={(!isArchitect && !forgeData.name.trim()) || isIgniting} 
              className="flex-1 bg-white hover:bg-[#FFF200] text-black py-3 rounded-[8px] font-black uppercase text-[10px] tracking-widest transition-all shadow-lg active:scale-95 disabled:grayscale"
            >
              {isIgniting ? 'TRANSMITTING...' : 'START CLAN'}
            </button>
          </div>
        </div>
      )}

      <p className="text-center text-[8px] text-white/20 uppercase tracking-widest italic leading-relaxed px-4">"ONE CLAN. ONE CREW. ONE IDENTITY. SOVEREIGNTY IS THE REWARD OF STAKE DOMINANCE."</p>
    </div>
  );
};

export default ClanForge;
