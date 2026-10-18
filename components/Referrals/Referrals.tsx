import React, { useState } from 'react';
import RoomShell from '../RoomShell';
import { useBrain } from '../../logic/brainfile';
import { useReferralRoster } from './referralFirestore';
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
  const { tier1Recruits, networkRecruits, tier3Count, tier4Count, loading } = useReferralRoster(acolyte?.uid);

  return (
    <RoomShell title="REFERRALS">
      {/* Mobile-only layout optimization: removed legacy desktop max-width and sm px override */}
      <div className="font-mono text-white flex flex-col h-full w-full pb-8 pt-4 px-4">
        
        {/* INDUSTRIAL TAB NAVIGATION - HUMAN NOMENCLATURE */}
        <div className="flex border border-[#D32F2F] bg-[#101014]/60 backdrop-blur-md rounded-[12px] overflow-hidden mb-8 shrink-0">
          <button 
            onClick={() => setActiveTab('HUB')}
            className={`flex-1 py-5 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${
              activeTab === 'HUB' ? 'bg-[#D32F2F] text-white shadow-xl' : 'text-white/65 hover:text-white hover:bg-white/5'
            }`}
          >
            RECRUITMENT CONTROL
          </button>
          <button 
            onClick={() => setActiveTab('WORKSHEET')}
            className={`flex-1 py-5 text-[11px] font-black uppercase tracking-[0.4em] transition-all ${
              activeTab === 'WORKSHEET' ? 'bg-[#FFD600] text-black shadow-xl' : 'text-white/65 hover:text-white hover:bg-white/5'
            }`}
          >
            MULTIPLIER EXPLANATION
          </button>
        </div>

        {/* VIEWPORT AREA */}
        <div className="animate-in fade-in duration-500">
          {activeTab === 'HUB' ? (
            <div className="flex flex-col space-y-8">
              <RecruitmentHub acolyte={acolyte} tier1Recruits={tier1Recruits} networkRecruits={networkRecruits} tier3Count={tier3Count} tier4Count={tier4Count} loading={loading} />
              <BountyRoster tier1Recruits={tier1Recruits} networkRecruits={networkRecruits} tier3Count={tier3Count} tier4Count={tier4Count} loading={loading} />
              <StickerForge />
              {/* GEMBOT BRIEFING CARD — bottom of recruitment tab */}
              <div className="bg-[#21222C]/70 backdrop-blur-md p-6 border border-white/10 shadow-[0_0_20px_rgba(255,214,0,0.05)] rounded-[12px]">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-3 h-3 bg-[#FFD600] animate-pulse rounded-full shadow-[0_0_10px_#FFD600]" />
                  <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-[0.4em] italic font-sans">Gembot: Recruitment Control</span>
                </div>
                <p className="text-[11px] text-white/80 italic leading-relaxed font-sans">
                  This room is your expansion terminal. Your referral link is permanent — it never changes and every signup through it is recorded to your network forever. Share it everywhere: in a text, an email, a post, or a sticker on a telephone pole. The QR code below encodes the same link for physical distribution — print it directly onto sticker stock from any home printer and deploy it anywhere foot traffic converts. When someone joins through your link and their cash-outs first reach 5,000 coins, you both receive 1,000 coins automatically — no action required. Referral codes lock in at signup, so the link has to be used before they create their account. The larger your network grows, the higher your Referral Coefficient climbs, and the closer you get to the Sky Limit. This is the only engine that works while you sleep.
                </p>
              </div>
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