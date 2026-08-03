import React from 'react';

/**
 * @docblock
 * Helper function to translate hex format to rgb values.
 */
export const hexToRgb = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return { r, g, b };
};

/**
 * @docblock
 * Helper function to translate rgb values to hex format.
 */
export const rgbToHex = (r: number, g: number, b: number) => {
  return "#" + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  }).join("").toUpperCase();
};

interface ColorSetProps {
  label: string;
  hexValue: string;
  onChange: (newHex: string) => void;
}

/**
 * @@docblock
 * COLOR_SET - THE CHROMATIC FEEDER
 * Precise RGB slider and real-time palette solder.
 */
export const ColorSet: React.FC<ColorSetProps> = ({ label, hexValue, onChange }) => {
  return (
    <div className="flex flex-col gap-4 p-4 bg-black/40 border border-white/5 rounded-[8px] font-mono">
      <label className="text-[9px] text-[#FF5E00] font-black uppercase tracking-widest">{label}</label>
      <div className="flex gap-4">
        <div className="w-12 h-12 rounded-[8px] border border-white/20 shadow-xl shrink-0" style={{ backgroundColor: hexValue }} />
        <input 
          value={hexValue}
          onChange={(e) => {
            const val = e.target.value.toUpperCase();
            if (val.startsWith('#') && val.length <= 7) {
              onChange(val);
            }
          }}
          className="flex-1 bg-black border border-white/10 p-3 rounded-[8px] text-xs font-black text-white outline-none focus:border-white font-mono"
        />
      </div>
    </div>
  );
};
