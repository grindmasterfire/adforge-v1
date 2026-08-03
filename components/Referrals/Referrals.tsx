import React, { useState } from 'react';
import RoomShell from '../RoomShell';
import { useBrain } from '../../logic/brainfile';
import RecruitmentHub from './organisms/RecruitmentHub';
import BountyRoster from './organisms/BountyRoster';
import StickerForge from './organisms/StickerForge';
import ClinicalWorksheet from './organisms/ClinicalWorksheet';

type ReferralsTab = 'HUB' | 'WORKSHEET';

/**
 * REFERRAL_BRIDGE - STRIKE 20 RE-SOLDER
 * Human-centric terminology and tight tactical layout.
 * Updated: Mobile layout polish - Removed legacy desktop width constraints.
 */
const Referrals: React.FC = () => {
  const { acolyte } = useBrain();
  const [activeTab, setActiveTab] = useState<ReferralsTab>('HUB');

  return (
    <RoomShell title="REFERRALS">
      {/* Mobile-only layout optimization: removed legacy desktop max-width and sm px override */}
      <div className="font-mono text-white flex flex-col h-full w-full pb-8 pt-4 px-4">
        
        {/* INDUSTRIAL TAB NAVIGATION - HUMAN NOMENCLATURE */}
        <div className="flex border border-[#D32F2F] bg-[#101014]/60 backdrop-blur-md rounded-[12px] overflow-hidden mb-8 shrink-0">
          <button 
            onClick={() => setActiveTab('HUB')}
            className={`flex-1 py-5 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${
              activeTab === 'HUB' ? 'bg-[#D32F2F] text-white shadow-xl' : 'text-white/30 hover:text-white hover:bg-white/5'
            }`}
          >
            RECRUITMENT CONTROL
          </button>
          <button 
            onClick={() => setActiveTab('WORKSHEET')}
            className={`flex-1 py-5 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${
              activeTab === 'WORKSHEET' ? 'bg-[#FFD600] text-black shadow-xl' : 'text-white/30 hover:text-white hover:bg-white/5'
            }`}
          >
            MULTIPLIER EXPLANATION
          </button>
        </div>

        {/* VIEWPORT AREA */}
        <div className="animate-in fade-in duration-500">
          {activeTab === 'HUB' ? (
            <div className="flex flex-col space-y-8">
              <RecruitmentHub acolyte={acolyte} />
              <BountyRoster acolyte={acolyte} />
              <StickerForge />
            </div>
          ) : (
            <ClinicalWorksheet />
          )}
        </div>

      </div>
    </RoomShell>
  );
};

export default Referrals;