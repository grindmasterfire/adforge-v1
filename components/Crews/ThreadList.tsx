import React from 'react';

/**
 * Interface definition representing an Enclave strategy discussion thread.
 * These threads are confidential, visible only to authorized crew officers/members.
 */
export interface EnclaveThread {
  id: string;
  category: 'ANNOUNCEMENT' | 'RAID_PLANNING' | 'INTEL_LOG';
  title: string;
  body?: string; // opening message of the thread
  author: string;
  hash: string;
  timestamp: string;
  replies: number;
}

/**
 * Properties required by the ThreadList component to render the enclave's active discussions.
 */
interface ThreadListProps {
  /** The collection of active threads fetched securely from Firestore for the specific crew enclave. */
  threads: EnclaveThread[];
  /** Helper function to map thread categories to their specific thematic design color palettes. */
  getCatColor: (cat: string) => string;
}

/**
 * ThreadList Component
 * 
 * Renders a list of encrypted/classified strategy and raid planning threads inside the Enclave Board.
 * This component handles only visual presentation and categorization styling, offloading state
 * orchestration to the parent EnclaveBoard container.
 * 
 * Documentation on Security Constraints:
 * - Thread details are pre-filtered by the parent's Firestore subscription listener, which enforces
 *   strict crew and role check boundaries before this component receives any data.
 */
export const ThreadList: React.FC<ThreadListProps> = ({ threads, getCatColor }) => {
  // If no threads exist, render a clean, thematic empty state matching the retro-cyberpunk aesthetic.
  if (threads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center text-white/60 border border-dashed border-white/5 rounded-[8px] bg-black/20">
        <span className="text-xl mb-2 font-mono">📡</span>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] font-mono">
          NO INTEL TRANSMISSIONS FOUND ON THIS SECTOR
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/5 font-mono">
      {threads.map((t) => (
        <div 
          key={t.id} 
          className="py-4 group cursor-pointer hover:bg-white/[0.02] transition-colors flex items-center justify-between px-2 w-full"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              {/* Category indicator: Styled according to the severity and urgency of the topic */}
              <span className={`text-[8px] font-black px-2 py-0.5 border rounded uppercase ${getCatColor(t.category)}`}>
                {t.category.replace('_', ' ')}
              </span>
              <h5 className="text-[12px] font-black text-white group-hover:text-[#FFD600] transition-colors uppercase tracking-wider">
                {t.title}
              </h5>
              {t.body && <p className="text-[10px] text-white/75 normal-case leading-relaxed break-words mt-1">{t.body}</p>}
            </div>
            {/* Thread metadata: Authors are represented with aliases, and hashes ensure cryptographically distinct posts */}
            <div className="flex items-center gap-4 text-[9px] font-bold text-white/60 uppercase italic">
              <span>By {t.author}</span>
              <span>Hash: {t.hash}</span>
              <span>{t.timestamp}</span>
            </div>
          </div>
          {/* Activity / Response indicator showing how many replies are currently logged in the sub-collection */}
          <div className="flex flex-col items-end">
            <span className="text-[14px] font-black text-[#FFD600]/80 group-hover:animate-pulse">
              {t.replies}
            </span>
            <span className="text-[7px] text-white/10 uppercase font-black tracking-widest">
              TRANSMISSIONS
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};
