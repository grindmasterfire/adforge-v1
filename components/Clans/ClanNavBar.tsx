import React from 'react';

type ClanViewTab = 'SIGNAL' | 'ENCLAVE' | 'MEMBERS' | 'RAFFLES' | 'HALL' | 'SOVEREIGNTY' | 'REGISTRY';

interface ClanNavBarProps {
  activeTab: ClanViewTab;
  onTabChange: (tab: ClanViewTab) => void;
  viewerWeight: number;
  isArchitect: boolean;
  onShowCharter: () => void;
}

/**
 * CLAN_NAV_BAR - MOBILE STACKED NAVIGATION
 * Completely eliminates brackets and horizontal scrolling on 375px screens.
 * Uses a compact grid structure to keep all navigation elements highly visible.
 */
export const ClanNavBar: React.FC<ClanNavBarProps> = ({ 
  activeTab, 
  onTabChange, 
  viewerWeight, 
  isArchitect, 
  onShowCharter 
}) => {
  const tabs: { id: ClanViewTab; label: string; minWeight?: number }[] = [
    { id: 'SIGNAL', label: 'SIGNAL' },
    { id: 'ENCLAVE', label: 'ENCLAVE', minWeight: 70 },
    { id: 'MEMBERS', label: 'MEMBERS' },
    { id: 'RAFFLES', label: 'RAFFLES' },
    { id: 'HALL', label: 'HALL' },
    { id: 'SOVEREIGNTY', label: 'SOVEREIGNTY', minWeight: 100 },
    { id: 'REGISTRY', label: 'REGISTRY' }
  ];

  return (
    <div className="flex flex-col p-2 bg-[#101014] border border-white/10 rounded-[8px] w-full font-mono shadow-2xl">
      {/* TABS GRID */}
      <div className="grid grid-cols-4 gap-1 w-full">
        {tabs.map(tab => {
          const isGated = tab.minWeight ? viewerWeight < tab.minWeight : false;
          const isDisabled = (isGated && !isArchitect);
          const isActive = activeTab === tab.id;
          
          return (
            <button 
              key={tab.id} 
              onClick={() => onTabChange(tab.id)} 
              disabled={isDisabled} 
              className={`py-2 px-1 rounded-[4px] text-[8px] font-black uppercase tracking-wider transition-all text-center border ${isActive ? 'bg-[#FFF200] text-black border-[#FFF200] shadow-[0_0_10px_rgba(255,242,0,0.2)]' : 'bg-white/5 text-white/75 border-white/5 hover:bg-white/10 hover:text-white'} ${isDisabled ? 'opacity-20 cursor-not-allowed' : ''}`}
            >
              {tab.label}
            </button>
          );
        })}
        {/* READ CHARTER INTEGRATED AS THE 8TH SLOT */}
        <button 
          onClick={onShowCharter}
          className="py-2 px-1 rounded-[4px] text-[8px] font-black uppercase tracking-wider transition-all text-center border bg-black hover:bg-white/5 border-[#FFD600] text-[#FFD600] shadow-[0_0_10px_rgba(255,214,0,0.1)] active:scale-[0.98]"
        >
          CHARTER
        </button>
      </div>
    </div>
  );
};
