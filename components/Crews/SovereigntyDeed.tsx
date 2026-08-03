import React from 'react';
import { RegistryCrew } from './constants';

interface SovereigntyDeedProps {
  crew: RegistryCrew;
}

/**
 * SOVEREIGNTY_DEED
 * The visual "Deed Certificate" for unit legal validation.
 * Displays high-trust forensic metadata and pure gold watermark.
 */
const SovereigntyDeed: React.FC<SovereigntyDeedProps> = ({ crew }) => {
  const forgeDate = "2026-01-14 08:00 UTC"; 
  const founderHash = crew.founder_id.slice(0, 12).toUpperCase();

  return (
    <div className="bg-[#101014]/60 backdrop-blur-xl border-2 border-[#FFD700]/30 p-10 rounded-[12px] relative overflow-hidden shadow-[0_0_80px_rgba(255,215,0,0.1)] font-mono">
      {/* GOLD WATERMARK EMISSION */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[200px] opacity-5 pointer-events-none select-none">
        {crew.emblem || '🏴‍C'}
      </div>

      <div className="relative z-10 flex flex-col gap-8">
        <div className="flex justify-between items-start border-b border-white/5 pb-6">
          <div className="flex flex-col">
            <h3 className="text-3xl font-black text-[#FFD700] uppercase tracking-tighter">DEED OF SOVEREIGNTY</h3>
            <span className="text-[10px] text-white/40 uppercase font-black tracking-widest mt-1">UNIT SERIAL: {crew.id}</span>
          </div>
          <div className="bg-[#FFD700] text-black px-4 py-2 rounded-[4px] font-black text-[10px] uppercase">
            STATUS: ACTIVE LEGITIMACY
          </div>
        </div>

        <div className="grid grid-cols-2 gap-10">
          <div className="flex flex-col gap-2">
            <span className="text-[9px] text-white/30 uppercase font-black tracking-widest">FORGE DATE (UTC)</span>
            <span className="text-sm font-black text-white">{forgeDate}</span>
          </div>
          <div className="flex flex-col gap-2 text-right">
            <span className="text-[9px] text-white/30 uppercase font-black tracking-widest">ORIGIN FOUNDER HASH</span>
            <span className="text-sm font-black text-[#FFD700]">{founderHash}</span>
          </div>
        </div>

        <div className="bg-black/40 p-6 border border-white/5 rounded-[8px] flex flex-col gap-4 text-center">
          <p className="text-[9px] text-white/40 leading-relaxed uppercase italic">
            "THIS DOCUMENT CERTIFIES THE ABSOLUTE SOVEREIGNTY OF THE UNIT KNOWN AS {crew.name}. 
            PRODUCTION RIGHTS AND RAFFLE SEEDING PRIVILEGES ARE BOUND TO THIS DEED.
            TRANSFER REQUIRES THE THREE-STEP ATOMIC HANDSHAKE PROTOCOL."
          </p>
        </div>

        <div className="flex justify-between items-center text-[8px] text-white/10 uppercase tracking-[0.4em] font-black italic">
          <span>ADFORGE AUDIT V1.3</span>
          <span>SOLDERED IDENTITY SECURE</span>
        </div>
      </div>
    </div>
  );
};

export default SovereigntyDeed;