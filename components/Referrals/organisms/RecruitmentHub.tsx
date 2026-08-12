import React, { useState } from 'react';
import { AcolyteData } from '../../../types';
import NetworkPowerWorksheet from './NetworkPowerWorksheet';

interface RecruitmentHubProps {
  acolyte: AcolyteData | null;
}

// Single source of truth for referral domain — avoids hardcoding across handlers
const REFERRAL_BASE = 'adforge.win';

/**
 * RECRUITMENT_HUB - STRIKE 20 RE-SOLDER
 * Role: Human-centric control node for expansion.
 * Purged: ACTIVE_SOLDER_UPLINK, redundant labels.
 */
const RecruitmentHub: React.FC<RecruitmentHubProps> = ({ acolyte }) => {
  const [copied, setCopied] = useState(false);

  // RE-SOLDER: Read real referral_code field populated on user profile to properly route system attributes
  const eternalId = acolyte?.referral_code || "-------";
  const adLink = `https://${REFERRAL_BASE}/join?ref=${eternalId}`;

  const totalPoints = acolyte?.referral_points || 0;
  // Coefficient Physics: 1.00 base + (points / 40000)
  const currentMult = 1.00 + (totalPoints / 40000);

  // Copy link to clipboard with transient feedback
  const handleCopy = () => {
    navigator.clipboard.writeText(adLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Web Share API integration: only render button if browser supports it
  const handleShare = async () => {
    try {
      await navigator.share({
        title: 'Join me on AdForge',
        text: `We both get 1,000 coins when you earn your first 5,000. Sign up here: ${adLink}`,
        url: adLink,
      });
    } catch (err) {
      // User cancelled share dialog — no error handling needed
    }
  };

  // SMS share with pre-filled pitch; opens native SMS client
  const handleSMS = () => {
    const smsBody = `Hey, join me on AdForge. We both get 1,000 coins when you earn your first 5,000. Sign up here: ${adLink}`;
    window.location.href = `sms:?body=${encodeURIComponent(smsBody)}`;
  };

  // Email share with pre-filled subject and body; opens default mail client
  const handleEmail = () => {
    const emailSubject = 'Join me on AdForge — we both get paid';
    const emailBody = `Hey,%0D%0A%0D%0AJoin me on AdForge. We both get 1,000 coins when you earn your first 5,000 coins.%0D%0A%0D%0ASign up here: ${adLink}%0D%0A%0D%0ASee you inside.`;
    window.location.href = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${emailBody}`;
  };

  return (
    <div className="flex flex-col gap-6 font-mono pb-8">

      {/* REFERRAL TREE SHARE LINK */}
      <div className="bg-[#21222C]/70 backdrop-blur-md p-6 border border-[#D32F2F] shadow-[0_0_20px_rgba(211,47,47,0.1)] rounded-[12px]">
        <h4 className="text-[10px] text-white/40 uppercase tracking-[0.4em] font-black mb-4 italic font-sans">REFERRAL TREE SHARE LINK</h4>

        {/* Link display container with copy button */}
        <div className="flex flex-col gap-0 items-stretch overflow-hidden rounded-[8px] border border-white/10">
          <div className="bg-black/60 p-4 font-mono text-sm text-[#FFD600] break-words flex items-center shadow-inner">
            {adLink}
          </div>
          <button
            onClick={handleCopy}
            className="bg-[#FFD600] hover:bg-[#FFF200] text-black font-black uppercase text-xs tracking-[0.3em] px-8 py-4 transition-all active:scale-95 whitespace-nowrap border-t border-black/20"
          >
            {copied ? "COPIED" : "COPY LINK"}
          </button>
        </div>

        {/* SHARING SUITE - vertical stack of distribution vectors */}
        <div className="flex flex-col gap-2 mt-4">
          {/* SHARE button: only render if navigator.share is available (not all browsers support Web Share API) */}
          {typeof navigator !== 'undefined' && navigator.share && (
            <button
              onClick={handleShare}
              className="bg-[#FF5E00] hover:bg-[#FF8C42] text-black font-black uppercase text-xs tracking-[0.3em] px-8 py-4 transition-all active:scale-95 w-full rounded-[4px]"
            >
              SHARE
            </button>
          )}

          {/* SMS button: opens native SMS with pre-written pitch */}
          <button
            onClick={handleSMS}
            className="bg-[#FFD600] hover:bg-[#FFF200] text-black font-black uppercase text-xs tracking-[0.3em] px-8 py-4 transition-all active:scale-95 w-full rounded-[4px]"
          >
            SMS
          </button>

          {/* EMAIL button: opens default mail client with pre-filled fields */}
          <button
            onClick={handleEmail}
            className="bg-[#FF5E00] hover:bg-[#FF8C42] text-black font-black uppercase text-xs tracking-[0.3em] px-8 py-4 transition-all active:scale-95 w-full rounded-[4px]"
          >
            EMAIL
          </button>
        </div>
      </div>

      {/* REFERRAL MULTIPLIER GRID */}
      <div className="grid grid-cols-1 gap-6">
        <div className="bg-black border-2 border-[#FFD600] p-8 flex flex-col items-center justify-center relative overflow-hidden rounded-[12px] shadow-2xl group">
          <div className="absolute inset-0 bg-gradient-to-t from-[#FFD600]/5 to-transparent pointer-events-none" />
          <span className="text-[10px] text-[#FF5E00] font-black uppercase tracking-widest mb-4">REFERRAL MULTIPLIER</span>
          <div className="text-7xl font-black text-[#FFD600] mb-2 font-mono drop-shadow-[0_0_20px_rgba(255,214,0,0.3)]">
            {currentMult.toFixed(2)}x
          </div>
        </div>

        <div className="bg-[#21222C]/70 backdrop-blur-md border border-[#D32F2F] p-8 rounded-[12px] shadow-xl">
          <div className="flex justify-between items-end mb-4 px-1">
            <span className="text-[10px] text-white/60 font-black uppercase tracking-widest italic">Coefficient Worksheet</span>
          </div>

          {/* THE NETWORK POWER WORKSHEET SOLDER */}
          <NetworkPowerWorksheet />
        </div>
      </div>

      {/* GEMBOT BRIEFING CARD */}
      <div className="bg-[#21222C]/70 backdrop-blur-md p-6 border border-white/10 shadow-[0_0_20px_rgba(255,214,0,0.05)] rounded-[12px]">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-3 h-3 bg-[#FFD600] animate-pulse rounded-full shadow-[0_0_10px_#FFD600]" />
          <span className="text-[10px] text-[#FFD600] font-black uppercase tracking-[0.4em] italic font-sans">Gembot: Recruitment Control</span>
        </div>
        <p className="text-[11px] text-white/50 italic leading-relaxed font-sans">
          This room is your expansion terminal. Your referral link is permanent — it never changes and every signup through it is recorded to your network forever. Share it everywhere: in a text, an email, a post, a sticker on a telephone pole. The QR code below encodes the same link for physical distribution. When someone joins through your link and cashes out for the first time, you both receive 1,000 coins automatically — no action required. The larger your network grows, the higher your Referral Coefficient climbs, and the closer you get to the Sky Limit. This is the only engine that works while you sleep.
        </p>
      </div>
    </div>
  );
};

export default RecruitmentHub;