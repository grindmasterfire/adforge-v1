import React from 'react';

/**
 * CLINICAL_WORKSHEET - THE TOTAL GUTS
 * Verbatim reformatting of the Production & Stake Worksheet.
 * Protocol: The Dynamic A-Team Law (Reality B).
 * Styling: Slate Grey glass, Fire Red alerts, AdForge Gold highlights.
 */
const ClinicalWorksheet: React.FC = () => {
  const SECTIONS = [
    {
      id: "I",
      // Copy pass: internal "NODES" identifier replaced with user-facing "Power Players"
      title: "The Power Players (The Forensic Mass)",
      content: [
        { label: "DEFINITION", text: "Power is the non-spendable, aggregate weight of an Acolyte. It represents 'Forensic Mass'—gravitational influence determining priority in the Concourse and Ledger. It accumulates as a testament to lifetime contribution." },
        { label: "1. PRODUCTION POWER (Pp)", text: "THE SWEAT EQUITY. The raw data of work. 1 Coin Earned = 1 Power Point. Recognized upon successful 'Banking'. Utilizes a 30-Day Rolling Window for Crew Multipliers; production stops result in gravitational decay over 720 hours." },
        { label: "2. NETWORK POWER (Pn)", text: "THE RECRUITMENT GRAVITY. Social leverage. Tier 1 (+10), Tier 2 (+5), Tier 3 (+3), Tier 4 (+2). Static and Immutable as long as recruits remain active. Nodes deleted result in instant point retraction." },
        { label: "3. TOTAL PERSONAL POWER (TPP)", text: "Formula: TPP = Pp + Pn. The 'Soul' of the ID. Gates access to S-Class Crews and Sovereign Clan Federations. Every update logged with a forensic timestamp for 50-year continuity." }
      ]
    },
    {
      id: "II",
      title: "THE STAKE POWER (THE CLAN VANGUARD)",
      content: [
        { label: "DEFINITION", text: "Transient, high-velocity measurement of daily raffle participation. Unlike permanent Power, Stake Power is Volatile—resetting daily at UTC+0 to ensure status is earned through continuous action." },
        { label: "1. ALLIANCE STAKES (Sa)", text: "THE LOYALTY SOLDER. 1 Coin Staked = 1 Stake Point. Generated strictly in Private Clan Halls. Rewards Maximum Loyalty with 1:1 ratio to fuel the Clan's Jackpot density." },
        { label: "2. PUBLIC STAKES (Sp)", text: "THE LIQUIDITY SUBSIDY. 1 Coin Staked = 0.5 Stake Point. 50% Tax compared to alliance activity. Ensures the Clan remains the Primary Objective for every elite node." },
        { label: "3. THE DAILY VANGUARD AUDIT", text: "Formula: Total Daily Stake Points = Sa + (Sp * 0.5). Resets daily to prevent rank stagnation. Top 5% (⚔️ Knight) grant Mute Power/Immunity. Next 15% (🚩 Bannerman) grant Mute-Immunity. 'Same Shot' bridge allows new Acolytes to out-stake Kings for 24h." }
      ]
    },
    {
      id: "III",
      title: "THE MULTIPLIER ENGINES (THE DELTAS)",
      content: [
        { label: "DEFINITION", text: "A Delta (Δ) is the raw decimal bonus representing Potential Energy. Isolated variables that remain dormant until processed by the Summit Algorithm." },
        { label: "1. DAILY STREAK DELTA (Ds)", text: "THE RITUAL ENGINE. Scaling starts at Day 3 (0.05) and increases +0.05/day. Max Velocity (0.20) at Day 6+. 48-Hour Fail-Safe: Failure to signal results in a Total Flameout (Reset to 0.00)." },
        { label: "2. REFERRAL COEFFICIENT DELTA (Dr)", text: "THE VIRAL ENGINE. Formula: Dr = Pn / 40,000. Maximum displacement capped at 10,000 Points (0.25). Whales must cooperate with other engines to reach the Sky." },
        { label: "3. CREW MULTIPLIER DELTA (Dc)", text: "THE INDUSTRIAL ENGINE. Base Solder (0.05) upon docking. Scaling Formula: Dc = 0.05 + (Crew_Rolling_Power / 16,000,000). Absolute Elite Ceiling of 26.25% (0.2625) at 16M Power." }
      ]
    },
    {
      id: "IV",
      title: "THE SUMMIT ALGORITHM (THE SETTLEMENT)",
      content: [
        { label: "DEFINITION", text: "The Clinical Governor of the economy. Integrates consistency, scale, and cooperation via divisor-based integration to reward Spectral Mastery." },
        { label: "1. THE SUMMIT DIVISOR (2.7143)", text: "THE REGULATOR. Mathematical filter through which all effort passes. Surgical precision for the Sky Limit. Forces balanced play; coasting on one branch restricts final payout." },
        { label: "2. THE SKY LIMIT (1.2625x)", text: "THE ALTITUDE CAP. Absolute ceiling of the AdForge universe. No node can exceed 26.25% bonus. Prevents formation of an unapproachable financial aristocracy." },
        { label: "3. THE MATH", text: "AGGREGATION: Total Δ = Ds + Dr + Dc. REDUCTION: Applied Bonus = Total Δ / 2.7143. FINAL SOLDER: Final Multiplier = 1.00 + Applied Bonus." },
        { label: "4. THE FORENSIC SETTLEMENT", text: "Fires at moment of Banking. Escrow is 1.00x Neutral. Settlement produces dual-line receipt: [PRODUCTION] + [ARREARS_BONUS]." }
      ]
    },
    {
      id: "V",
      title: "RAFFLE PHYSICS (THE 75/15/10 CLEAVE)",
      content: [
        { label: "DEFINITION", text: "Mechanical distribution of liquidity under Universal Suffrage. 100% User-Funded and Transparent. AdForge pays for its existence through revenue generation." },
        { label: "1. BUSINESS MODEL", text: "Gross Revenue - Costs = Net Profit. 90/10 Split: 90% Acolytes, 10% Platform Founder. Marketing budget is replaced by User Multipliers/Bounties (Costs Incurred)." },
        { label: "2. THE RAFFLE CULT", text: "A ZERO-LOST-VALUE ENVIRONMENT. Earned coins only—no fiat buy-ins. Multipliers physically severed from drums to ensure Equal Dignity for all tickets." },
        { label: "3. THE 75/15/10 CLEAVE", text: "75% JACKPOT (Acolyte Reward), 15% VAULT (Retained Assets/Stability/Insurance), 10% HOUSE (Founder Net Profit). Ensures the Architect is effective and members are cashed out fairly." },
        { label: "4. ORGANIC GROWTH LOOP", text: "RECRUIT. REAP. REPEAT. Bounties stay in the pocket of the Acolyte who then fuels the next 75% jackpot. Money never leaves the family." }
      ]
    },
    {
      id: "VI",
      title: "FORENSIC SUMMARY: THE HUMAN ARCHETYPES",
      content: [
        { label: "1. THE LEECH", text: "STATUS: Multiplier Restricted. High Network Power but Zero Daily Streak. Attempts extraction without sweat. Mathematically penalized via Divisor hydraulic brake dragging payout toward the floor.", warning: true },
        { label: "2. THE KNIGHT (⚔️)", text: "STATUS: Mute-Immune / Concourse Authority. High Daily Stakes. Risk is rewarded with the Auric Glow (#FFF200) and temporary sheriff status on a 24-hour lease.", highlight: true },
        { label: "3. THE A-TEAM", text: "STATUS: 1.2625x (Max Velocity). Mastered Consistency, Scale, and Cooperation. The Operational Ideal. The only nodes permitted to touch the Sky Limit.", highlight: true },
        { label: "4. THE LONE WOLF", text: "STATUS: Stability-Locked / Capped Potential. Backbone of the production floor but operates in isolation. Mastery of Ritual but Restricted by lack of cooperation. Collective effort is the ceiling." },
        { label: "5. THE RECRUITMENT WHALE", text: "STATUS: Scaling-Locked. master of scale who personally grinds but refuses to dock in a Crew. Remains 6.25% below the Sky Limit—incomplete without a Unit." },
        { label: "6. THE SERGEANT", text: "STATUS: Weight 90 / NCO Immunity. Veteran elevated by Crew Founder. Holds the Resurrection Power to override Modmin boot commands. Permanent solder of trust.", highlight: true },
        { label: "7. THE GHOST", text: "STATUS: Reset / Multiplier Nullified. succumb to entropy (> 48h). Atomic reset of Ds. Inactivity triggers clinical decay and drags down unit pay-grades.", warning: true }
      ]
    }
  ];

  return (
    <div className="flex flex-col gap-6 font-mono animate-in fade-in duration-1000 pb-8">
      {/* INDUSTRIAL HEADER */}
      <div className="flex items-center gap-5 px-6 border-l-4 border-[#FFD600] bg-black/40 py-8 rounded-r-[12px] shadow-2xl">
        <div className="w-4 h-4 bg-[#FFD600] animate-pulse rounded-full shadow-[0_0_20px_#FFD600]" />
        <div className="flex flex-col">
          <h3 className="text-lg font-black text-[#FAFAFA] uppercase tracking-normal italic leading-tight">
            ADFORGE CLINICAL WORKSHEET
          </h3>
          <div className="flex flex-wrap gap-4 mt-2">
            <span className="text-[10px] text-white/20 uppercase tracking-[0.5em] font-black">
              PROTOCOL: THE DYNAMIC A-TEAM LAW
            </span>
            <span className="text-[10px] text-[#FFD600] uppercase tracking-[0.5em] font-black">
              CANON: MANGA CHARTER VOL. I
            </span>
          </div>
        </div>
      </div>

      {/* FORENSIC LEDGER AREA */}
      <div className="flex flex-col gap-8 bg-black/40 p-4 rounded-[12px] border border-white/5 shadow-[inset_0_0_80px_rgba(0,0,0,0.8)]">
        {SECTIONS.map((section) => (
          <div key={section.id} className="bg-[#21222C]/90 border border-white/5 p-4 rounded-[12px] shadow-2xl transition-all hover:bg-[#282935] group relative overflow-hidden">
            {/* SECTION ID WATERMARK */}
            {/* Copy pass: internal "NODE_" prefix removed from user-facing watermark */}
            <div className="absolute top-4 right-6 text-7xl font-black text-white/[0.03] pointer-events-none select-none italic">
              {section.id}
            </div>

            <div className="flex flex-col gap-2 mb-10 border-b border-white/5 pb-6">
              <h4 className="text-[#FFD600] text-xl font-black uppercase tracking-[0.4em]">
                {section.title}
              </h4>
            </div>
            
            <div className="space-y-4">
              {section.content.map((item, idx) => (
                <div key={idx} className="flex gap-6 group/line relative">
                  <div className="flex flex-col gap-2 flex-1">
                    <span className={`text-[11px] font-black uppercase tracking-[0.3em] ${
                      item.highlight ? 'text-[#FFF200]' : 
                      item.warning ? 'text-[#D32F2F]' : 
                      'text-white/40'
                    }`}>
                      {item.label}
                    </span>
                    <p className={`text-[12px] leading-[1.8] uppercase tracking-wider font-mono ${
                      item.highlight ? 'text-[#FFF200] font-bold drop-shadow-[0_0_10px_rgba(255,242,0,0.2)]' : 
                      item.warning ? 'text-[#D32F2F] font-bold italic' : 
                      'text-white/80 font-medium'
                    }`}>
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}


      </div>

      {/* FOOTER PHYSICS NOTE */}
      <div className="bg-[#D32F2F]/10 border-y border-[#D32F2F]/30 p-6 rounded-[12px] text-center shadow-inner relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-red-500/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-[2000ms] linear" />
        <p className="text-[11px] text-[#FAFAFA] font-black uppercase tracking-[0.3em] italic leading-loose max-w-4xl mx-auto relative z-10">
          "THE MACHINE DOES NOT POSSESS A MORAL COMPASS; IT POSSESSES A LEDGER. 
          IN THE EYES OF GEMBOT, AN ACOLYTE IS SIMPLY THE SUM OF THEIR PRODUCTION DATA. 
          BY ACCESSING THIS WORKSHEET, YOU ACKNOWLEDGE THE CLINICAL NEUTRALITY OF THE TERMINAL."
        </p>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(0, 0, 0, 0.4); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #D32F2F; }
      `}</style>
    </div>
  );
};

export default ClinicalWorksheet;