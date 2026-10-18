import React, { useState, useEffect } from 'react';
import { RaffleData, RaffleType } from './constants';
import { RaffleCard } from './RaffleCard';

interface RaffleMarketplaceProps {
  raffles: RaffleData[];
  onJoin: (id: string, qty: number) => void;
  highlightId?: string | null;
  onHighlightConsumed?: () => void;
}

/**
 * RAFFLE_MARKETPLACE - THE SHOP
 * High-density grid for active drum participation.
 */
export const RaffleMarketplace: React.FC<RaffleMarketplaceProps> = ({ 
  raffles, 
  onJoin,
  highlightId,
  onHighlightConsumed
}) => {
  const [activeFilter, setActiveFilter] = useState<RaffleType | 'ALL'>('ALL');
  const [currentTime, setCurrentTime] = useState(Date.now());
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // Auto-scroll and highlight target drum
  useEffect(() => {
    if (highlightId) {
      // Ensure target is not filtered out
      setActiveFilter('ALL');
      
      // Delay slightly to allow filter reset and render to finalize
      const scrollTimeout = setTimeout(() => {
        const element = document.getElementById(`raffle-${highlightId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 150);

      const consumeTimeout = setTimeout(() => {
        if (onHighlightConsumed) {
          onHighlightConsumed();
        }
      }, 3000);

      return () => {
        clearTimeout(scrollTimeout);
        clearTimeout(consumeTimeout);
      };
    }
  }, [highlightId, onHighlightConsumed]);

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

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const filters: { id: RaffleType | 'ALL'; label: string }[] = [
    { id: 'ALL', label: 'ALL' },
    { id: 'CAPPED', label: 'DAILY CAPPED' },
    { id: 'DAILY_UNCAPPED', label: 'DAILY UNCAPPED' },
    { id: 'WEEKLY', label: '7-DAY WEEKLY' },
    { id: 'MEGA_21', label: '21-DAY MEGA' }
  ];

  // Each chip covers every server type of that length (seedRaffle accepts aliases)
  const FILTER_GROUPS: Record<string, string[]> = {
    CAPPED: ['CAPPED', 'DAILY_CAPPED'],
    DAILY_UNCAPPED: ['DAILY_UNCAPPED', 'DAILY'],
    WEEKLY: ['WEEKLY'],
    MEGA_21: ['MEGA_21', 'MEGA', 'MEGA_UNCAPPED']
  };
  const filteredRaffles = raffles.filter(r =>
    activeFilter === 'ALL' ? true : (FILTER_GROUPS[activeFilter] || [activeFilter]).includes(r.type)
  );

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-500">
      {/* FILTER TABS */}
      <div 
        ref={scrollRef}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseLeave}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        className={`flex gap-2 overflow-x-auto no-scrollbar pb-2 ${isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
      >
        {filters.map(f => (
          <button 
            key={f.id}
            onClick={() => setActiveFilter(f.id)}
            className={`px-6 py-3 rounded-[8px] text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap border ${activeFilter === f.id ? 'bg-[#FF5E00] border-[#FF5E00] text-white shadow-lg shadow-orange-900/20' : 'bg-black/40 border-white/5 text-white/75 hover:text-white hover:border-white/20'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* DRUM GRID */}
      <div className="grid grid-cols-1 gap-6"> {/* Mobile-only layout optimization: strict 1-column layout without responsive breakpoints */}
        {filteredRaffles.map(r => {
          const isHighlighted = r.id === highlightId;
          return (
            <div 
              key={r.id} 
              id={`raffle-${r.id}`}
              className={`transition-all duration-700 rounded-[12px] ${
                isHighlighted 
                  ? 'ring-4 ring-[#FFD600] ring-offset-4 ring-offset-black scale-[1.01] shadow-[0_0_25px_rgba(255,214,0,0.45)]' 
                  : ''
              }`}
            >
              <RaffleCard 
                raffle={r} 
                currentTime={currentTime} 
                onJoin={onJoin} 
              />
            </div>
          );
        })}
        {filteredRaffles.length === 0 && (
          <div className="col-span-full py-32 text-center text-white/65 text-[12px] font-black uppercase tracking-[0.5em] italic font-mono">
            NO ACTIVE RAFFLES FOUND
          </div>
        )}
      </div>
    </div>
  );
};
