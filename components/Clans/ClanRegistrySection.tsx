import React from 'react';
import { ClanRegistry } from './ClanRegistry';
import ClanForge from './ClanForge';

interface ClanRegistrySectionProps {
  registryMode: 'BROWSE' | 'FORGE';
  setRegistryMode: (mode: 'BROWSE' | 'FORGE') => void;
  handleSelectClan: (id: string) => void;
  viewerWeight: number;
  btnBrowseId?: string;
  btnForgeId?: string;
}

/**
 * ClanRegistrySection
 * Purpose: Renders the unified alliance directory browse / forge toggle element.
 * Extracted to meet strict atomic file limit complexity boundaries.
 */
export const ClanRegistrySection: React.FC<ClanRegistrySectionProps> = ({
  registryMode,
  setRegistryMode,
  handleSelectClan,
  viewerWeight,
  btnBrowseId = 'btn-registry-browse',
  btnForgeId = 'btn-registry-forge',
}) => {
  return (
    <div className="flex flex-col gap-8">
      {/* Sub Navigation bar for Alliance browsing/forging */}
      <div className="flex border-b border-white/5 bg-black/20 rounded-t-[12px] overflow-hidden">
        <button 
          onClick={() => setRegistryMode('BROWSE')}
          className={`flex-1 py-4 text-[9px] font-black uppercase tracking-[0.25em] transition-all font-mono ${registryMode === 'BROWSE' ? 'bg-[#FFD600] text-black shadow-lg' : 'text-white/30 hover:text-white'}`}
          id={btnBrowseId}
        >
          BROWSE ALLIANCES
        </button>
        <button 
          onClick={() => setRegistryMode('FORGE')}
          className={`flex-1 py-4 text-[9px] font-black uppercase tracking-[0.25em] transition-all font-mono ${registryMode === 'FORGE' ? 'bg-[#FF5E00] text-white shadow-lg' : 'text-white/30 hover:text-white'}`}
          id={btnForgeId}
        >
          FORGE NEW FEDERATION
        </button>
      </div>

      {/* Conditional rendering between Browse Index and Federation Forge layout screen */}
      {registryMode === 'BROWSE' ? (
        <ClanRegistry 
          onSelectClan={handleSelectClan} 
          onTreatyRequest={(id) => handleSelectClan(id)} 
          viewerIsKing={viewerWeight === 100} 
        />
      ) : (
        <ClanForge />
      )}
    </div>
  );
};
