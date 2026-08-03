import React from 'react';

interface ForgeIdentityProps {
  data: { name: string; motto: string; manifesto: string };
  onChange: (updates: Partial<{ name: string; motto: string; manifesto: string }>) => void;
}

/**
 * FORGE_IDENTITY - THE SCRIPTORIUM
 * Captures foundational unit identity. Updated to support 1000 words.
 */
const ForgeIdentity: React.FC<ForgeIdentityProps> = ({ data, onChange }) => {
  return (
    <div className="flex flex-col gap-4 font-mono animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex flex-col gap-4">
        {/* CREW NAME */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">CREW NAME (24 CHARS MAX)</label>
          <input
            value={data.name}
            onChange={(e) => onChange({ name: e.target.value.toUpperCase().slice(0, 24) })}
            placeholder="ENTER CREW NAME..."
            className="bg-black border border-white/10 p-3 rounded-[6px] text-lg font-black text-white outline-none focus:border-white shadow-inner uppercase font-mono"
          />
        </div>

        {/* UNIT MOTTO */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">UNIT MOTTO (60 CHARS MAX)</label>
          <input
            value={data.motto}
            onChange={(e) => onChange({ motto: e.target.value.toUpperCase().slice(0, 60) })}
            placeholder="ENTER UNIT MOTTO..."
            className="bg-black/40 border border-white/10 p-2.5 rounded-[6px] text-xs text-white/60 outline-none focus:border-white/40 shadow-inner uppercase italic font-mono"
          />
        </div>

        {/* UNIT CHARTER */}
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between items-end">
            <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">UNIT CHARTER (UP TO 1000 WORDS)</label>
            <span className={`text-[8px] font-black ${data.manifesto.length >= 7500 ? 'text-[#D32F2F]' : 'text-white/20'}`}>
              {data.manifesto.length} / 8000 CHARS
            </span>
          </div>
          <textarea
            value={data.manifesto}
            onChange={(e) => onChange({ manifesto: e.target.value.toUpperCase().slice(0, 8000) })}
            placeholder="DEFINE YOUR LAWS. STATE YOUR STANDARDS. OUTLINE YOUR CULTURE."
            className="bg-black/60 border border-white/10 p-3 rounded-[6px] text-xs text-white/60 outline-none focus:border-white/20 min-h-[140px] resize-none uppercase leading-normal font-mono"
          />
        </div>
      </div>
    </div>
  );
};

export default ForgeIdentity;