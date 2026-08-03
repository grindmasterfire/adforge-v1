import React from 'react';

interface NavCardProps {
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}

/**
 * NAV_CARD_MOLECULE - STRIKE 19 PURITY
 * Standardized interaction node for room switching.
 * Logic: Strictly Icon + Room Label. Purged ACCESS_NODE metadata.
 */
const NavCard: React.FC<NavCardProps> = ({ onClick, label, icon }) => {
  return (
    <div 
      onClick={onClick}
      className="radiance-card flex flex-col items-center justify-center p-6 group text-center rounded-[12px]"
    >
      {/* SIGIL NODE: ELECTRIC YELLOW (#FFFF00) */}
      <div className="text-[#FFFF00] mb-4 group-hover:scale-110 transition-transform drop-shadow-[0_0_8px_rgba(255,255,0,0.2)]">
        {icon}
      </div>

      {/* LABEL NODE: PURE GOLD (#FFD700) */}
      <h3 className="text-xl font-black text-[#FFD700] uppercase tracking-[0.2em] leading-tight font-mono">
        {label}
      </h3>
    </div>
  );
};

export default NavCard;