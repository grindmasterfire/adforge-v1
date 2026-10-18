import React from 'react';

export interface EnclaveThread {
  id: string;
  classification: 'TOP_SECRET' | 'ALLIANCE_INTEL' | 'UNIT_AUDIT';
  origin_unit: string;
  title: string;
  body?: string; // opening message of the thread
  author: string;
  timestamp: string;
  replies: number;
}

interface ThreadListProps {
  /** The collection of active alliance threads fetched from the ledger */
  threads: EnclaveThread[];
  /** Callback fired when a thread row is selected (for future drilldowns or actions) */
  onSelectThread?: (threadId: string) => void;
}

const LABEL_MAP: Record<string, string> = {
  TOP_SECRET: 'Top Secret',
  ALLIANCE_INTEL: 'Alliance Intel',
  UNIT_AUDIT: 'Unit Audit',
};

/**
 * ThreadList Component
 * 
 * Renders the list of active alliance threads in a high-density, vertical stacked layout
 * optimized for 375px mobile viewports. It completely avoids side-by-side tables or 
 * tight horizontal row wraps that collide or cause horizontal scroll on narrow displays.
 * 
 * @param props ThreadListProps containing the threads list
 */
export const ThreadList: React.FC<ThreadListProps> = ({ threads, onSelectThread }) => {
  /**
   * Translates thread classification into high-contrast tactical badge colors
   * 
   * @param cls The classification string
   * @returns Tailwind class string for style pairing
   */
  const getBadgeStyle = (cls: string): string => {
    switch (cls) {
      case 'TOP_SECRET':
        return 'bg-red-950/60 text-red-400 border-red-900/50';
      case 'ALLIANCE_INTEL':
        return 'bg-yellow-950/60 text-[#FFD600] border-yellow-700/30';
      default:
        return 'bg-zinc-900/60 text-zinc-400 border-zinc-800';
    }
  };

  if (threads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 border border-white/5 bg-black/20 rounded-[8px] text-center">
        <span className="text-[10px] text-white/75 font-bold uppercase tracking-wider mb-1">
          No Alliance Threads
        </span>
        <p className="text-[8px] text-white/60 uppercase tracking-widest leading-relaxed">
          The registry is currently clear of open treaties.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-white/5 overflow-y-auto custom-scrollbar flex-1">
      {threads.map((t) => (
        <div
          key={t.id}
          onClick={() => onSelectThread?.(t.id)}
          className="py-4 px-2 group cursor-pointer hover:bg-white/[0.02] transition-colors flex flex-col gap-2.5"
        >
          {/* Main Info Section (Stack) */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <div>
                <span className={`text-[8px] font-black px-2 py-0.5 border rounded-sm uppercase tracking-widest ${getBadgeStyle(t.classification)}`}>
                  {LABEL_MAP[t.classification] || t.classification}
                </span>
              </div>
              <h5 className="text-[11px] font-black text-white group-hover:text-[#FFD600] transition-colors uppercase tracking-wider leading-relaxed break-words">
                {t.title}
              </h5>
              {t.body && <p className="text-[10px] text-white/75 normal-case leading-relaxed break-words mt-1">{t.body}</p>}
            </div>

            {/* Metadata Section - Stacked for narrow screen breathing room */}
            <div className="flex flex-col gap-1 text-[8px] font-bold text-white/65 uppercase italic tracking-wide">
              <div className="flex items-center gap-1">
                <span className="text-white/15">Unit Origin:</span>
                <span className="text-[#FFD600]/60">{t.origin_unit}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span>By {t.author}</span>
                <span className="text-white/10">•</span>
                <span>{t.timestamp}</span>
              </div>
            </div>
          </div>

          {/* Transmissions Counter Row - Placed underneath to avoid squishing */}
          <div className="flex items-center justify-between border-t border-white/5 pt-2 mt-1">
            <span className="text-[7px] text-white/15 uppercase font-black tracking-widest">
              Transmissions
            </span>
            <span className="text-[13px] font-black text-[#FFD600] group-hover:animate-pulse">
              {t.replies}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};
