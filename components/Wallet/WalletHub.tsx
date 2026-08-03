import React, { useState } from 'react';
import SystemInbox from './SystemInbox';
import LittleGemHotline from './LittleGemHotline';

type WalletTab = 'NOTICES' | 'HOTLINE';

/**
 * WALLET_HUB - THE MASTER BRIDGE
 * Coordinator for the Office communication shards.
 */
const WalletHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<WalletTab>('NOTICES');
  const [hasUnread, setHasUnread] = useState(false);

  const handleTabChange = (tab: WalletTab) => {
    setActiveTab(tab);
    if (tab === 'NOTICES') setHasUnread(false);
  };

  return (
    <div className="flex flex-col gap-6 font-mono">
      {/* TAB NAVIGATION */}
      <div className="flex border-b border-white/5 bg-black/20 rounded-t-[12px] overflow-hidden">
        <button 
          onClick={() => handleTabChange('NOTICES')}
          className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.4em] transition-all relative ${
            activeTab === 'NOTICES' ? 'bg-[#21222C] text-white shadow-lg' : 'text-white/30 hover:text-white'
          }`}
        >
          OFFICE NOTICES
          {hasUnread && (
            <span className="absolute top-4 right-1/4 w-2 h-2 rounded-full bg-[#D32F2F] animate-ping" />
          )}
        </button>
        <button 
          onClick={() => handleTabChange('HOTLINE')}
          className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.4em] transition-all relative ${
            activeTab === 'HOTLINE' ? 'bg-[#21222C] text-white shadow-lg' : 'text-white/30 hover:text-white'
          }`}
        >
          LIVE HOTLINE
        </button>
      </div>

      {/* SHARD VIEWPORT */}
      <div className="min-h-0">
        {activeTab === 'NOTICES' ? <SystemInbox /> : <LittleGemHotline />}
      </div>
    </div>
  );
};

export default WalletHub;