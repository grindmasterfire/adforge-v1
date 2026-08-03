import React from 'react';

interface ForgeVisualsProps {
  data: { emblem: string; hue1: string; hue2: string; name: string; motto: string };
  onChange: (updates: Partial<{ emblem: string; hue1: string; hue2: string }>) => void;
}

/**
 * FORGE_VISUALS - THE SPECTRUM LAB
 * Real-time customization with full RGB control and ASCII Scriptorium.
 */
const ForgeVisuals: React.FC<ForgeVisualsProps> = ({ data, onChange }) => {
  
  const ColorSet = ({ label, colorKey, hexValue }: { label: string; colorKey: 'hue1' | 'hue2'; hexValue: string }) => {
    return (
      <div className="flex flex-col gap-4 p-4 bg-black/40 border border-white/5 rounded-[8px]">
        <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">{label}</label>
        
        {/* HEX INPUT */}
        <div className="flex gap-4">
          <div className="w-12 h-12 rounded-[8px] border border-white/20 shadow-xl shrink-0" style={{ backgroundColor: hexValue }} />
          <input 
            value={hexValue}
            onChange={(e) => {
              let val = e.target.value.toUpperCase();
              if (!val.startsWith('#')) {
                val = '#' + val;
              }
              // Only allow valid hex characters and limit length to 7
              const hexPattern = /^#[0-9A-F]{0,6}$/;
              if (hexPattern.test(val)) {
                onChange({ [colorKey]: val });
              }
            }}
            className="flex-1 bg-black border border-white/10 p-3 rounded-[8px] text-xs font-black text-white outline-none focus:border-white font-mono"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5 font-mono animate-in fade-in slide-in-from-right-4 duration-500 pb-2">
      
      {/* SOVEREIGN PREVIEW NODE */}
      <div className="flex flex-col gap-2">
        <label className="text-[9px] text-white/20 uppercase font-black tracking-widest">REAL-TIME UNIT PREVIEW</label>
        <div 
          className="bg-[#16161E]/95 backdrop-blur-3xl border border-white/5 rounded-[8px] p-4 shadow-xl relative overflow-hidden flex flex-row gap-4 min-h-[110px]"
          style={{ 
            borderColor: data.hue1, 
            boxShadow: `inset 0 -10px 20px ${data.hue2}33, 0 0 20px ${data.hue1}11`
          }}
        >
          <div className="w-[60px] h-[60px] flex-shrink-0 relative flex items-center justify-center bg-black/60 rounded-[6px] border border-white/5 overflow-hidden">
            <pre className="text-[7px] leading-[0.8] font-black whitespace-pre font-mono" style={{ color: data.hue1 }}>
              {data.emblem || 'NO SIGNAL'}
            </pre>
          </div>
          <div className="flex-1 flex flex-col justify-center min-w-0">
            <h2 className="text-lg font-black uppercase tracking-tight leading-none truncate font-mono" style={{ color: data.hue1 }}>
              {data.name || 'CREW NAME'}
            </h2>
            <span className="text-[9px] font-black uppercase tracking-widest mt-1 font-mono" style={{ color: data.hue2 }}>
              DRAFT STATE
            </span>
            <p className="text-white/60 text-[9px] italic line-clamp-2 mt-1 leading-normal font-mono">
              "{data.motto || 'NO MOTTO DEFINED'}"
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5"> {/* Mobile-only layout optimization: strict 1-column layout without responsive breakpoints */}
        {/* ASCII SCRIPTORIUM */}
        <div className="flex flex-col gap-2">
          <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">ASCII SCRIPTORIUM (20X20)</label>
          {/* Underscore placeholder removed — plain text per standing rule */}
          <textarea
            value={data.emblem}
            onChange={(e) => onChange({ emblem: e.target.value.slice(0, 400) })}
            placeholder="DRAW WITH CHARACTERS..."
            className="bg-black border border-white/10 p-3 rounded-[6px] text-[7px] leading-[0.85] font-black outline-none focus:border-white h-[150px] resize-none font-mono tracking-widest uppercase shadow-inner"
            style={{ color: data.hue1 }}
          />
          <p className="text-[8px] text-white/20 uppercase tracking-widest italic font-mono mt-0.5">
            Standard JetBrains Mono alignment. Space is clinical.
          </p>
        </div>

        {/* SPECTRUM HUB */}
        <div className="flex flex-col gap-6">
          <ColorSet label="UNIT GLOW" colorKey="hue1" hexValue={data.hue1} />
          <ColorSet label="UNIT EMBER" colorKey="hue2" hexValue={data.hue2} />
        </div>
      </div>
    </div>
  );
};

export default ForgeVisuals;