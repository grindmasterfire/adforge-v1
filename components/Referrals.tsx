/**
 * UNIT 18.4: REFERRAL CENTRAL NERVE (MOBILE-ONLY INTEGRATION)
 * Protocol: Fluid full-bleed display wrapper.
 * Updated: Removed legacy desktop max-width constraints on the outer wrapper.
 */
import React, { useState } from 'react';
import RoomShell from './RoomShell';
import { useBrain } from '../logic/brainfile';
// RE-SOLDER: Wire live hook from referralFirestore to substitute hardcoded arrays
import { useReferralRoster } from './Referrals/referralFirestore';

const Referrals: React.FC = () => {
  const { acolyte } = useBrain();
  const [copied, setCopied] = useState(false);

  // Canon (Bug #45): Fetch real referral_code field populated on user profile to properly route system attributes
  const eternalId = acolyte?.referral_code || "-------";
  // Dynamically assemble recruitment redirect link using the authentic referral registration token
  const adLink = `adforge.win/join?ref=${eternalId}`;

  // RE-SOLDER: Wire parent component to consume live data from the useReferralRoster hook in referralFirestore.ts
  const { tier1Recruits, networkRecruits, loading } = useReferralRoster(acolyte?.uid);

  const handleCopy = () => {
    navigator.clipboard.writeText(adLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentBuff = acolyte ? (acolyte.multiplier).toFixed(2) : "1.00";
  const totalPoints = acolyte?.referral_points || 0;
  // Progress to 1.25x cap (10,000 points)
  const progressPercent = Math.min(100, (totalPoints / 10000) * 100);

  return (
    <RoomShell title="REFERRAL NERVE">
      {/* Mobile-only layout optimization: removed legacy desktop max-width constraint to prevent horizontal clipping */}
      <div className="font-mono text-white flex flex-col h-full w-full space-y-8 pb-20">
        
        {/* 1. YOUR RECRUITMENT AD */}
        <div className="bg-[#21222C]/60 backdrop-blur-md p-6 border border-[#D32F2F] shadow-[0_0_15px_rgba(211,47,47,0.1)] rounded-[12px]">
          <h4 className="text-[10px] text-white/40 uppercase tracking-[0.4em] font-black mb-4 italic">Your Recruitment Ad</h4>
          <div className="flex flex-col gap-0 items-stretch overflow-hidden rounded-[8px]">
            <div className="flex-1 bg-black/60 border border-white/10 p-4 font-mono text-sm text-[#FFD600] break-all flex items-center">
              {adLink}
            </div>
            <button 
              onClick={handleCopy}
              className="bg-[#FFD600] hover:bg-[#FFF200] text-black font-black uppercase text-xs tracking-[0.3em] px-8 py-4 transition-all active:scale-95 whitespace-nowrap"
            >
              {copied ? "COPIED" : "COPY LINK"}
            </button>
          </div>
        </div>

        {/* 2. POWER GAUGE: RECRUITMENT COEFFICIENT */}
        <div className="grid grid-cols-1 gap-6">
          <div className="bg-black border-2 border-[#FFD600] p-6 flex flex-col items-center justify-center relative overflow-hidden group rounded-[12px]">
            <div className="absolute inset-0 bg-gradient-to-t from-[#FFD600]/5 to-transparent"></div>
            <span className="text-[10px] text-[#FF5E00] font-black uppercase tracking-widest mb-4">RECRUITMENT COEFFICIENT</span>
            <div className="text-5xl font-black text-[#FFF200] mb-2 font-mono">{currentBuff}x</div>
            <div className="text-[10px] text-white/40 uppercase font-bold font-mono">{totalPoints.toLocaleString()} Points Total</div>
          </div>
          
          <div className="bg-[#21222C]/60 backdrop-blur-md border border-[#D32F2F] p-6 flex flex-col justify-center rounded-[12px]">
            <div className="flex justify-between items-end mb-3">
              <span className="text-[10px] text-white/60 font-black uppercase tracking-widest italic">Coefficient Progress</span>
              <span className="text-[10px] text-[#FFD600] font-bold font-mono">CAP: 1.25x (10K PTS)</span>
            </div>
            <div className="h-6 bg-black/60 border border-white/10 p-1 rounded-[4px]">
              <div 
                className="h-full bg-gradient-to-r from-[#D32F2F] to-[#FFD600] transition-all duration-1000 shadow-[0_0_15px_rgba(211,47,47,0.3)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-[9px] text-white/30 uppercase mt-4 leading-relaxed font-bold font-mono">
              POINTS EARNED: T1 (+10) | T2 (+5) | T3 (+3) | T4 (+2). FUEL THE MACHINE.
            </p>
          </div>
        </div>

        {/* 3. LIQUID BOUNTY: TIER 1 ROSTER */}
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-end px-2">
            <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-white/80">Tier 1 Liquid Bounty Roster</h4>
            <span className="text-[9px] font-bold text-[#FFD600] uppercase font-mono">Bounty: 1,000 Coins / $1.00</span>
          </div>
          <div className="grid grid-cols-1 gap-1">
            {loading ? (
              <div className="p-8 text-center text-white/40 text-[10px] font-mono tracking-widest uppercase animate-pulse">
                LOADING_T1_ROSTER...
              </div>
            ) : tier1Recruits.length === 0 ? (
              <div className="bg-[#21222C]/60 border border-[#D32F2F]/20 p-6 rounded-[12px] text-center text-xs text-white/30 uppercase tracking-widest font-mono">
                {/* Bracket label removed — plain text only per standing rule */}
                NO DIRECT ACOLYTES RECRUITED YET
              </div>
            ) : (
              tier1Recruits.map((recruit, idx) => {
                const bountyPercent = Math.min(100, (recruit.production / 5000) * 100);
                return (
                  <div key={idx} className="bg-[#21222C]/60 border border-[#D32F2F] p-4 flex flex-col gap-4 rounded-[12px]">
                    <div className="w-40 shrink-0">
                      <span className="text-[10px] text-white/40 uppercase block mb-1">Acolyte</span>
                      <span className="text-sm font-black text-white uppercase">{recruit.alias}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-[9px] text-white/40 uppercase font-bold font-mono">PRODUCTION: {recruit.production.toLocaleString()} / 5,000</span>
                        {recruit.secured && <span className="text-[9px] text-[#FFD600] font-black uppercase">BOUNTY SECURED</span>}
                      </div>
                      <div className="h-2 bg-black border border-white/5 rounded-[4px] overflow-hidden">
                        <div 
                          className={`h-full transition-all duration-500 ${recruit.secured ? 'bg-[#FFD600]' : 'bg-[#D32F2F]'}`}
                          style={{ width: `${bountyPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 4. NETWORK ROSTER: T2-T4 */}
        <div className="flex flex-col gap-4">
          <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-white/40 px-2">Extended Network (Redacted)</h4>
          <div className="grid grid-cols-2 gap-1">
            {loading ? (
              <div className="p-4 text-center text-white/40 text-[10px] font-mono tracking-widest uppercase animate-pulse col-span-2">
                LOADING_EXTENDED_NETWORK...
              </div>
            ) : networkRecruits.length === 0 ? (
              <div className="bg-[#21222C]/60 border border-[#D32F2F]/20 p-6 rounded-[12px] text-center text-xs text-white/30 uppercase tracking-widest font-mono col-span-2">
                NO EXTENDED NETWORK MEMBERS
              </div>
            ) : (
              networkRecruits.map((n, i) => (
                <div key={i} className="bg-[#21222C]/60 border border-[#D32F2F] p-4 flex flex-col rounded-[12px]">
                  <span className="text-[8px] text-white/30 uppercase font-black">Tier {n.tier}</span>
                  <span className="text-[10px] font-bold text-white/60 mb-2">{n.alias}</span>
                  <div className="flex flex-col border-t border-white/5 pt-2 gap-1">
                    <div className="flex justify-between items-center">
                      <span className="text-[8px] text-white/30 uppercase font-bold">POWER YIELD</span>
                      <span className="text-[10px] text-[#FFD600] font-black font-mono">+{n.points} PTS</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[8px] text-white/30 uppercase font-bold">COIN PROD.</span>
                      <span className="text-[10px] text-white/40 font-mono">{n.coins} C</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 5. GUERRILLA STICKER FORGE */}
        <div className="bg-black border-2 border-[#D32F2F] p-8 flex flex-col items-center text-center shadow-2xl relative rounded-[12px]">
          <div className="absolute top-2 left-2 text-[8px] text-[#D32F2F] font-black tracking-widest opacity-40 uppercase">Guerrilla Protocol V1.3</div>
          <h2 className="text-2xl font-black text-[#FFD600] uppercase tracking-[0.3em] mb-2">ADFORGE RECRUITMENT AD</h2>
          <p className="text-white font-black text-sm uppercase mb-4 italic">"WE BOTH GET PAID: 1,000 COIN BONUS WHEN YOU EARN YOUR FIRST $5."</p>
          <p className="text-[#FAFAFA] text-[7px] font-bold uppercase tracking-widest opacity-40 mb-8 font-mono">
            1000:1 MATH IS LAW // 90/10 REVENUE SPLIT
          </p>
          
          <div className="w-48 h-48 bg-white p-4 mb-8 rounded-[8px]">
            {/* Mock QR Code Body */}
            <div className="w-full h-full bg-black flex flex-col items-center justify-center gap-2 border border-black">
               <div className="w-12 h-12 border-2 border-white"></div>
               <span className="text-[8px] text-white uppercase font-black tracking-widest font-mono">Scan to Join</span>
            </div>
          </div>

          <div className="flex gap-4 no-print">
            <button 
              onClick={() => window.print()}
              className="bg-[#D32F2F] hover:bg-[#FF0000] text-white font-black uppercase text-xs tracking-[0.4em] py-4 px-10 transition-all active:scale-95 rounded-[8px]"
            >
              PRINT STICKER AD
            </button>
          </div>
        </div>

        {/* RECRUITMENT LAW PURGE */}
        <div className="p-6 border border-white/10 bg-black/40 rounded-[12px]">
          <p className="text-[9px] text-white/30 font-mono uppercase text-center leading-loose tracking-widest italic">
            AdForge is a human production co-op. Your recruitment ad is your contribution to the platform's stability. 
            Maintain the integrity of the network. Recruit. Reap. Repeat.
          </p>
        </div>

      </div>
    </RoomShell>
  );
};

export default Referrals;