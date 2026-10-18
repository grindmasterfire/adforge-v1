import React, { useState, useEffect } from 'react';
import { AcolyteData } from '../../types';
import { db, handleFirestoreError, OperationType } from '../../logic/firebase';
import { collection, getDocs } from 'firebase/firestore';

interface CommunityMark {
  alias: string;
  role: 'Founder' | 'Sergeant' | 'Mod' | 'Admin' | 'Acolyte';
  isTop100?: boolean;
  intel: string;
}

interface OutpostRoute {
  id: string;
  name: string;
  category: string;
  link: string;
  marks: CommunityMark[];
}

interface BClassOutpostProps {
  acolyte: AcolyteData | null;
}

type BClassTab = 'CONCERNING' | 'SPONSORS';

/**
 * B_CLASS_SPONSORS - THE DUAL-TAB SOLDER
 * Role: Human-centric external route directory + Canon archive.
 * CONCERNING tab: static canon copy (paragraph form, Sprint 14 rewrite -
 *   see ADDENDUM_concerning_b-class_rewrite.md). Explains Profit Law ($0
 *   to AdForge) and Reward Law (0 AdCoins to Acolytes) - B-Class links
 *   pay real external money, never AdCoins.
 * SPONSORS tab: live directory read from Firestore 'b_class_outposts'
 *   collection. Each outpost carries a marks[] array (Community Marks -
 *   see CommunityNotes/IntelSolder.tsx for the write path). Empty state
 *   is expected until outposts are seeded - not a bug.
 * Sprint 14: CONCERNING rewritten from bulleted/sectioned canon dump to
 *   flowing paragraph copy per Founder direction - bullets read as
 *   "useless and soulless" for this content.
 */
const BClassOutpost: React.FC<BClassOutpostProps> = ({ acolyte }) => {
  // activeSubTab controls dual-tab selection; outposts holds live Firestore sponsors data
  const [activeSubTab, setActiveSubTab] = useState<BClassTab>('CONCERNING');
  const [outposts, setOutposts] = useState<OutpostRoute[]>([]);

  // Fetch B-Class outpost list on component mount to sync live community marks/directory
  useEffect(() => {
    const fetchOutposts = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'b_class_outposts'));
        const list: OutpostRoute[] = [];
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: data.id || docSnap.id,
            name: data.name || '',
            category: data.category || '',
            link: data.link || '',
            marks: data.marks || []
          });
        });
        setOutposts(list);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'b_class_outposts');
      }
    };
    fetchOutposts();
  }, []);

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'Founder': return 'text-[#FFD600]';
      case 'Sergeant': return 'text-[#D32F2F]';
      case 'Mod': return 'text-[#FF5E00]';
      default: return 'text-white/75';
    }
  };

  const isElite = (mark: CommunityMark) => 
    mark.role === 'Founder' || mark.role === 'Sergeant' || mark.isTop100;

  return (
    <div className="flex flex-col gap-10 animate-in fade-in duration-700">
      
      {/* INTERNAL SUB-NAVIGATION */}
      <div className="flex gap-4 border-b border-white/5 pb-2">
        {(['CONCERNING', 'SPONSORS'] as const).map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveSubTab(tab)}
            className={`px-6 py-2 text-[10px] font-black uppercase tracking-[0.3em] transition-all relative ${
              activeSubTab === tab ? 'text-[#FFD600]' : 'text-white/60 hover:text-white/75'
            }`}
          >
            {tab}
            {activeSubTab === tab && (
              <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#FFD600] shadow-[0_0_10px_#FFD600]" />
            )}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4 px-2 border-l-4 border-[#FFD600]">
        <h4 className="text-[16px] font-black uppercase tracking-[0.5em] text-[#FFD600] italic">B-CLASS SPONSORS</h4>
      </div>

      {activeSubTab === 'CONCERNING' ? (
        /* Sprint 14: rewritten from bulleted canon dump to flowing paragraph
            copy per Founder direction. Content sourced verbatim from
            ADDENDUM_concerning_b-class_rewrite.md - do not re-fragment
            into bullets without Founder sign-off. */
        <div className="bg-[#16161E]/95 border-2 border-dashed border-[#FFD600]/40 p-4 rounded-[12px] shadow-2xl">
          <h5 className="text-base font-black text-[#FFD600] uppercase tracking-[0.3em] italic mb-4 border-b border-white/5 pb-3">
            Concerning B-Class Sponsors
          </h5>
          <div className="space-y-4 text-[11px] leading-relaxed text-white/70 font-sans">
            <p>B-Class exists because AdCoins alone don't pay every bill, and AdForge knows it. Everything else on this platform pays out in tokens — earned, tracked, and eventually cashed out through AdForge's own economy. B-Class is different on purpose: it's a curated directory of real, external, non-affiliated money-making opportunities, vetted and standing ready for any member who wants to round out their earning beyond what any single token platform could ever offer alone. AdForge takes nothing from these links — not a cent — and pays no AdCoins for using them, because the money made here is real money, made directly with the platform offering it, with nothing standing between a member and their payout.</p>
            <p>Every listing has been crawled and verified by Gembot before it ever reaches this page — these are "Confirmed Tunnels," stable and checked, not scraped links thrown up for search engine padding. Little Gem keeps the listings themselves clean, filtering out anything that shouldn't be here. What gets through spans real range: high-paying research and feedback studios like UserTesting or Prolific, where a member's opinion is worth real money; cashback and coupon engines like Rakuten or Honey, stacking savings on purchases someone was making anyway; other "get paid to" incentive chains like FlashRewards or InboxDollars, alternate routes for anyone still hungry to earn; and digital affiliate hubs like Amazon Associates or ClickBank for members ready to build something more serious. This is also fertile ground for Crews — a crew that scouts and works these platforms together isn't just farming coins inside AdForge, they're building outside income as a unit, which is exactly the kind of well-rounded hustle B-Class was built to support.</p>
            <p>Because these are external sites AdForge doesn't control, members need a way to know which ones are actually paying out today versus which have gone quiet — that's what the Marks are for. Sergeants, Knights, and Founders can leave a signed vouch directly on a listing: a Sergeant might mark UserTesting with "STABLE SIGNAL. I BANKED $20 HERE TODAY," and that stamp means something, because it's coming from someone who's actually put in the work and earned the rank to speak for it. Over time this turns B-Class from a directory into a living intelligence board — a place where Crews can scout for members already working these platforms, and where the whole community keeps each other honest about what's actually worth their time outside the walls of AdForge itself.</p>
          </div>
        </div>
      ) : (
        /* 2. THE SPONSOR REGISTRY — Breakpoint removed — mobile-only at 375px, no responsive variants */
        <div className="grid grid-cols-1 gap-10">
          {outposts.map((route) => (
            <div key={route.id} className="bg-[#21222C]/70 backdrop-blur-md border border-[#D32F2F] rounded-[12px] p-8 flex flex-col gap-8 shadow-2xl transition-all hover:border-[#FF5E00]/60 group/card">
              
              <div className="flex justify-between items-start border-b border-white/5 pb-6">
                <div className="flex flex-col">
                  <h3 className="text-xl font-black text-[#FFD600] uppercase tracking-[0.2em]">{route.name}</h3>
                  <span className="text-[10px] text-white/75 uppercase font-black tracking-[0.3em] mt-1 italic font-sans">verified link</span>
                </div>
                <span className="text-[9px] text-white/60 font-mono font-bold px-2 py-1 bg-black/40 rounded">#{route.id}</span>
              </div>

              <div className="flex flex-col gap-4">
                <span className="text-[9px] text-white/60 uppercase font-black tracking-[0.4em] italic px-1">Route Intelligence</span>
                <div className="flex flex-col gap-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                  {route.marks.map((mark, midx) => (
                    <div 
                      key={midx} 
                      className={`bg-black/60 p-5 rounded-[12px] border border-white/5 flex flex-col gap-2 transition-all hover:bg-black ${isElite(mark) ? 'border-[#FFF200]/30 shadow-[0_0_20px_rgba(255,242,0,0.15)] animate-glow' : ''}`}
                    >
                      <div className="flex justify-between items-center font-mono">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-black uppercase tracking-widest ${getRoleColor(mark.role)}`}>
                            [{mark.role.toUpperCase()}] {mark.alias}
                          </span>
                          {mark.isTop100 && (
                            <span className="text-[7px] text-black bg-[#FFF200] px-1.5 py-0.5 font-black rounded-[2px]">TOP 100</span>
                          )}
                        </div>
                        <span className="text-[8px] text-[#00FF00]/40 uppercase font-bold">VOUCHED</span>
                      </div>
                      <p className="text-[12px] text-white/80 leading-relaxed italic font-mono uppercase tracking-wide">
                        "{mark.intel}"
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-auto">
                <button 
                  onClick={() => window.open(route.link, '_blank')}
                  className="w-full bg-[#D32F2F] hover:bg-[#FF0000] text-[#FAFAFA] font-black py-6 uppercase text-[12px] tracking-[0.6em] rounded-[10px] border-b-4 border-red-950 transition-all active:scale-95 shadow-2xl"
                >
                  [ EXPLORE ROUTE ]
                </button>
                <p className="text-[8px] text-white/10 text-center mt-6 uppercase tracking-[0.3em] font-mono font-bold">
                  NOTICE: 0 COIN REWARD // EXTERNAL SETTLEMENT ONLY
                </p>
              </div>

            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 15px rgba(255, 242, 0, 0.1); }
          50% { box-shadow: 0 0 30px rgba(255, 242, 0, 0.25); }
        }
        .animate-glow { animation: glow 4s infinite ease-in-out; }
      `}</style>
    </div>
  );
};

export default BClassOutpost;