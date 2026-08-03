import React from 'react';

interface CommunityMark {
  alias: string;
  role: 'Founder' | 'Sergeant' | 'Mod' | 'Admin' | 'Acolyte';
  isTop100?: boolean;
  intel: string;
}

interface BClassOutpost {
  id: string;
  name: string;
  marks: CommunityMark[];
}

const CommunityNotesHub: React.FC = () => {
  const outposts: BClassOutpost[] = [
    { 
      id: 'B1', 
      name: 'TWITTER INTEL OUTPOST', 
      marks: [
        { alias: 'Founder_Prime', role: 'Founder', intel: 'STABLE TUNNEL. VOUCHED FOR RECRUITMENT.' },
        { alias: 'SERGEANT_STRIKE', role: 'Sergeant', isTop100: true, intel: 'ELITE VOUCH. HIGH CONVERSION DETECTED ON MOBILE TASKS.' }
      ] 
    },
    { 
      id: 'B2', 
      name: 'DISCORD COMMAND OUTPOST', 
      marks: [
        { alias: 'Shadow_Walker', role: 'Mod', intel: 'VOUCHED. SYNC YOUR HANDSHAKE HERE FOR ROLE BUFFS.' }
      ] 
    }
  ];

  const getRoleColor = (role: string) => {
    switch(role) {
      case 'Founder': return 'text-[#FFD600]';
      case 'Sergeant': return 'text-[#D32F2F]';
      case 'Mod': return 'text-[#FF5E00]';
      case 'Admin': return 'text-[#FFD600]';
      default: return 'text-white/40';
    }
  };

  return (
    <section className="flex flex-col gap-6 font-mono">
      <div className="flex items-center gap-3 px-2">
        <div className="w-2 h-2 bg-[#FFD600] rounded-sm"></div>
        <h4 className="text-[12px] font-black uppercase tracking-[0.4em] text-[#FFD600] italic">Community Outposts</h4>
      </div>
      
      <div className="grid grid-cols-1 gap-8"> {/* Breakpoint removed — mobile-only at 375px, no responsive variants */}
        {outposts.map((outpost) => (
          <div key={outpost.id} className="bg-[#16161E] border border-[#D32F2F]/40 rounded-[12px] p-8 flex flex-col gap-8 shadow-2xl transition-all hover:border-[#D32F2F]">
            <div className="flex justify-between items-center border-b border-white/5 pb-6">
              <div className="flex flex-col">
                <span className="text-[11px] text-[#FFD600] uppercase font-black tracking-widest">{outpost.name}</span>
                <span className="text-[8px] text-white/30 uppercase font-black mt-1">VERIFIED_CO-OP_LINK</span>
              </div>
              <div className="bg-[#D32F2F]/10 border border-[#D32F2F]/30 px-4 py-1.5 rounded-[4px]">
                <span className="text-[9px] text-[#D32F2F] font-black uppercase tracking-widest animate-pulse">GEMBOT VERIFIED</span>
              </div>
            </div>
            
            <div className="flex flex-col gap-4">
              <span className="text-[9px] text-white/20 uppercase font-black tracking-[0.3em] italic">Intelligence Reports</span>
              <div className="flex flex-col gap-3">
                {outpost.marks.map((mark, midx) => (
                  <div key={midx} className={`bg-black/60 p-4 rounded-[12px] border border-white/5 flex flex-col gap-3 hover:bg-black transition-colors ${mark.isTop100 ? 'border-[#FFF200]/30 shadow-[0_0_20px_rgba(255,242,0,0.1)]' : ''}`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-black uppercase tracking-widest font-mono ${getRoleColor(mark.role)}`}>
                          [{mark.role}] {mark.alias}
                        </span>
                        {mark.isTop100 && (
                          <span className="text-[8px] text-black bg-[#FFF200] px-2 py-0.5 font-black rounded-[2px] shadow-[0_0_10px_#FFF200]">
                            TOP 100
                          </span>
                        )}
                      </div>
                      <span className="text-[8px] text-[#00FF00]/60 uppercase font-black font-mono">AUTHENTICATED</span>
                    </div>
                    <p className="text-[11px] text-white/70 leading-relaxed italic font-mono uppercase tracking-wide">"{mark.intel}"</p>
                  </div>
                ))}
              </div>
            </div>
            
            <button className="w-full bg-[#D32F2F] hover:bg-red-700 text-[#FAFAFA] font-black py-5 uppercase text-[11px] tracking-[0.5em] rounded-[8px] border-b-4 border-red-950 transition-all active:scale-95 shadow-2xl">
              [ EXPLORE ROUTE ]
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CommunityNotesHub;