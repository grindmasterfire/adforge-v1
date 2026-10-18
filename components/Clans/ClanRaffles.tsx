import React, { useState, useEffect, useRef } from 'react';
import { MirroredPool } from './constants';
import { ClanRaffleCard } from './ClanRaffleCard';
import { ClanRaffleStarterModal } from './ClanRaffleStarterModal';
// Static clan raffle pool and filter data — extracted to ClanRafflesData.ts to enforce 250-line cap
import { CLAN_RAFFLE_FILTERS } from './ClanRafflesData';
import { useClanRaffles } from './ClanRafflesData';

interface ClanRafflesProps {
  viewerWeight: number;
  onJoinRaffle: (id: string, qty: number) => Promise<void> | void;
  clanId: string | undefined;
}

/**
 * ClanRaffles Component
 *
 * Replicates the visual structure and interface of RaffleMarketplace.tsx for the
 * exclusive alliance raffle environment. Includes swipeable tab navigation,
 * real-time drum feeds (fed by live Firestore listener), empty state feedback, and seeder modals.
 *
 * Sizing Decisions for 375px:
 * - Swipeable tab containers prevent line truncation or layout wrapping on small screens.
 * - Single-column `grid-cols-1` ensures visual density is balanced.
 * - Min-height interactive touch targets of 44px.
 */
const ClanRaffles: React.FC<ClanRafflesProps> = ({ viewerWeight, onJoinRaffle, clanId }) => {
  const [showStarter, setShowStarter] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [currentTime, setCurrentTime] = useState(Date.now());
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Live Firestore listener for clan raffles — replaces the static CLAN_MIRRORED_POOLS array
  const clanRaffles = useClanRaffles(clanId);

  // Real-time tick synchronizer (1Hz)
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Draggable horizontal filter swipe gesture handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
  };
  const handleMouseLeave = () => setIsDragging(false);
  const handleMouseUp = () => setIsDragging(false);
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollRef.current.scrollLeft = scrollLeft - walk;
  };

  const filteredRaffles = clanRaffles.filter(r =>
    activeFilter === 'ALL' ? true : r.mirror_type === activeFilter
  );

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500 w-full h-full min-h-0" id="raffles-deck">
      
      {/* ACTION BAR */}
      <div className="w-full bg-black/20 p-2 rounded-[12px] border border-white/5 backdrop-blur-md">
        <button 
          onClick={() => setShowStarter(true)}
          className="w-full bg-[#FF5E00] text-white px-4 py-2.5 rounded-[8px] text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-orange-600 transition-all border-b-4 border-orange-900 active:scale-95 text-center cursor-pointer"
        >
          Start a New Drum
        </button>
      </div>

      {/* FILTER TABS (SWIPEABLE/DRAGGABLE) */}
      <div 
        ref={scrollRef}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeave}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        className={`flex gap-2 overflow-x-auto no-scrollbar pb-2 ${isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
      >
        {CLAN_RAFFLE_FILTERS.map(f => (
          <button 
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={`px-6 py-3 rounded-[8px] text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border cursor-pointer ${activeFilter === f.id ? 'bg-[#FF5E00] border-[#FF5E00] text-white shadow-lg shadow-orange-900/20' : 'bg-black/40 border-white/5 text-white/75 hover:text-white hover:border-white/20'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* SCROLLABLE DRUM FEED CONTAINER */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-32 flex flex-col gap-4 w-full" id="raffles-feed-scrollbox">
        <div className="grid grid-cols-1 gap-4 w-full">
          {filteredRaffles.map(r => (
            <ClanRaffleCard 
              key={r.id} 
              raffle={r} 
              viewerWeight={viewerWeight}
              currentTime={currentTime}
              onJoin={onJoinRaffle} 
            />
          ))}
          {filteredRaffles.length === 0 && (
            <div className="col-span-full py-32 text-center opacity-10 text-[12px] font-black uppercase tracking-[1.5em] italic font-mono">
              NO ACTIVE DRUMS FOUND
            </div>
          )}
        </div>

        {/* GEMBOT EXPLAINER CARD: Slate Grey (#21222C) surface, Radiant White (#FAFAFA) body text */}
        {(activeFilter === 'ALL' || activeFilter === 'COMMON_ALLIANCE_DRUM' || activeFilter === 'ROYALTY_ALLIANCE_DRUM') && (
          <div className="bg-[#21222C] border border-white/10 p-5 rounded-[12px] shadow-lg flex flex-col gap-4 mt-4 font-sans">
            <div className="flex flex-col gap-1.5">
              <h5 className="text-[10px] font-black text-[#FF5E00] uppercase tracking-widest">
                Commoner Alliance Drum
              </h5>
              <p className="text-[10px] text-[#FAFAFA] leading-relaxed">
                The Commoner drum is open to every member in the federation — no rank required. Ticket price is set by whoever seeds it, same as any public drum. The 744-hour timer starts the moment the drum is seeded. If the federation dissolves before the draw, your tickets stay in your wallet and the drum runs to completion on schedule.
              </p>
            </div>
            
            <div className="flex flex-col gap-1.5">
              <h5 className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest">
                Royalty Alliance Drum
              </h5>
              <p className="text-[10px] text-[#FAFAFA] leading-relaxed">
                The Royalty drum is for royalty only — Bannermen, Knights, Mods, Admins, Sergeants and Kings — with tickets and stakes up to 10,000 coins. Higher entry price, larger jackpot pool, same 744-hour cycle. Rank is verified at the moment you attempt to join — if your standing changes after you've already staked, your existing tickets remain valid. Same dissolution protection applies.
              </p>
            </div>
          </div>
        )}

      </div>

      {/* STARTER MODAL */}
      {showStarter && (
        <ClanRaffleStarterModal 
          onClose={() => setShowStarter(false)}
          viewerWeight={viewerWeight}
        />
      )}
    </div>
  );
};

export default ClanRaffles;

