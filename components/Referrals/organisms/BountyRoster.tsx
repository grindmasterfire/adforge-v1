import React from 'react';

interface BountyRosterProps {
  tier1Recruits: any[];
  networkRecruits: any[];
  tier3Count: number;
  tier4Count: number;
  loading: boolean;
}

/**
 * @@docblock
 * BOUNTY_ROSTER - STRIKE 20 RE-SOLDER
 * Human-centric recruitment ledger.
 * Purged: DIRECT CONNECTION STATUS, MEMBER_ALIAS, PROGRESS_NODE labels.
 */
const BountyRoster: React.FC<BountyRosterProps> = ({ tier1Recruits, networkRecruits, tier3Count, tier4Count, loading }) => {

  if (loading) {
    return (
      <div className="p-8 text-center text-white/75 text-[10px] font-mono tracking-widest uppercase animate-pulse">
        LOADING RECRUITMENT LEDGER...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-10 font-mono animate-in fade-in duration-700">
      
      {/* THE HUMANIZED ROSTER */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-row justify-between items-end px-2 gap-4"> {/* Mobile-only layout optimization: forced row alignment for roster headers */}
          <div className="flex flex-col gap-1">
            <h4 className="text-[14px] font-black uppercase tracking-[0.5em] text-[#FAFAFA] italic font-sans">REFERRAL TREE BRANCHES</h4>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {tier1Recruits.length === 0 ? (
            <div className="bg-[#101014] border border-[#D32F2F]/20 p-6 rounded-[12px] text-center text-xs text-white/65 uppercase tracking-widest font-bold font-mono">
              No direct acolytes recruited yet
            </div>
          ) : (
            tier1Recruits.map((recruit, idx) => {
              const bountyPercent = Math.min(100, (recruit.production / 5000) * 100);
              return (
                <div key={idx} className="bg-[#101014] border border-[#D32F2F]/40 p-5 flex flex-row items-center gap-6 rounded-[12px] hover:border-[#D32F2F] transition-all group relative overflow-hidden animate-in slide-in-from-bottom-2 duration-300"> {/* Mobile-only layout optimization: forced row alignment for direct recruit items */}
                  <div className="w-40 shrink-0">
                    <span className="text-sm font-black text-white uppercase tracking-wider group-hover:text-[#FFD600] transition-colors font-mono">
                      {recruit.alias}
                    </span>
                  </div>
                  
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="flex justify-end items-end h-4">
                      {recruit.secured && (
                        <div className="bg-[#FFD600] text-black px-2 py-0.5 rounded-[4px] shadow-[0_0_15px_#FFD600] animate-pulse">
                          <span className="text-[8px] font-black uppercase tracking-tighter font-mono">BOUNTY SECURED</span>
                        </div>
                      )}
                    </div>
                    <div className="h-2 bg-black border border-white/5 rounded-full overflow-hidden shadow-inner font-mono">
                      <div 
                        className={`h-full transition-all duration-1000 ease-out rounded-full ${recruit.secured ? 'bg-[#FFD600]' : 'bg-gradient-to-r from-[#800000] to-[#D32F2F]'}`}
                        style={{ width: `${bountyPercent}%` }}
                      />
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[9px] text-white/75 font-mono font-bold">{recruit.production.toLocaleString()} / 5,000 CASHED OUT</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* NETWORK ROSTER NODE */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-4 px-2">
          <h4 className="text-[11px] font-black uppercase tracking-[0.5em] text-white/75 italic font-sans">Extended Network</h4>
          <div className="h-px flex-1 bg-white/5" />
        </div>

        <div className="grid grid-cols-2 gap-3"> {/* Mobile-only layout optimization: forced static 2-column grid layout for extended recruits without breakpoints */}
          {networkRecruits.length === 0 ? (
            <div className="col-span-2 bg-[#101014] border border-white/5 p-6 rounded-[12px] text-center text-xs text-white/60 uppercase tracking-widest font-mono">
              No extended network yet
            </div>
          ) : (
            networkRecruits.map((n, i) => (
              <div key={i} className="bg-[#21222C]/60 border border-[#D32F2F]/20 p-4 flex flex-col rounded-[12px] hover:border-[#D32F2F]/50 transition-all shadow-lg group font-mono animate-in fade-in-30">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[7px] text-white/65 uppercase font-black bg-black/40 px-1.5 py-0.5 rounded font-mono">T-{n.tier}</span>
                  <div className="w-1 h-1 rounded-full bg-[#D32F2F]/40 group-hover:bg-[#FFD600] transition-colors font-mono" />
                </div>
                
                <span className="text-[11px] font-black text-white/70 mb-4 tracking-widest uppercase truncate font-mono">
                  {n.alias}
                </span>
                
                <div className="flex flex-col border-t border-white/5 pt-3 gap-2">
                  <div className="flex justify-between items-center font-mono">
                    <span className="text-[7px] text-white/60 uppercase font-black tracking-widest font-mono">NETWORK PTS</span>
                    <span className="text-[10px] text-[#FFD600] font-black font-mono">+{n.points}</span>
                  </div>
                  <div className="flex justify-between items-center font-mono">
                    <span className="text-[7px] text-white/60 uppercase font-black tracking-widest font-mono">POWER</span>
                    <span className="text-[10px] text-white/75 font-bold font-mono">{n.coins.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

        {/* TIER 3 + 4 DEEP NETWORK — count only, no aliases (social engineering protection) */}
        {(tier3Count > 0 || tier4Count > 0) && (
          <section className="flex flex-col gap-3 font-mono">
            <div className="flex items-center gap-4 px-2">
              <h4 className="text-[11px] font-black uppercase tracking-[0.5em] text-white/60 italic font-sans">Deep Network</h4>
              <div className="h-px flex-1 bg-white/5" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#101014] border border-white/5 p-4 rounded-[12px] text-center">
                <span className="text-[9px] text-white/60 uppercase tracking-widest font-black block mb-2 font-mono">Tier 3</span>
                <span className="text-2xl font-black text-white/65 font-mono">{tier3Count}</span>
              </div>
              <div className="bg-[#101014] border border-white/5 p-4 rounded-[12px] text-center">
                <span className="text-[9px] text-white/60 uppercase tracking-widest font-black block mb-2 font-mono">Tier 4</span>
                <span className="text-2xl font-black text-white/65 font-mono">{tier4Count}</span>
              </div>
            </div>
          </section>
        )}
    </div>
  );
};

export default BountyRoster;