/**
 * CREW_SIGNAL PANEL LAYOUT STRATEGY & CONTRACT
 * --------------------------------------------
 * This component is designed to run in two distinct layouts depending on its parent context:
 * 1. Embassy Mode Tab (fixed height bounding context):
 *    - To eliminate dead empty space below the content (such as empty state or firewalls), the parent wrapper 
 *      in Crews.tsx specifies a fixed physical container height (`h-[280px]`) with `flex flex-col`.
 *    - This creates a strictly bounded viewport height so that flexbox math can resolve correctly.
 * 2. Standard View (full height viewport context):
 *    - Inherits parent height natively.
 * 
 * CORE RESPONSIVE FLEX DESIGN PRINCIPLES AT PLAY:
 * - Parent DIV: Configured with `flex flex-col h-full w-full` to set up the nested layout chain.
 * - Message List / Stream Area (div.flex-1): Uses `flex-1` and `overflow-y-auto`. This instructs the flexbox
 *   engine to grow and occupy ALL remaining vertical space in the bounded container, shrinking or expanding
 *   as needed, while containing message overflow within its own scrollable sub-viewport.
 * - Empty State Panel: Gets `flex-1 flex flex-col items-center justify-center`. By using `flex-1`, the empty state
 *   fills the message viewport and centers the "NO_SIGNALS_ACQUIRED" callout perfectly inside the available space,
 *   preventing collapsing or ugly gaps.
 * - Bottom Bar (Input Console / Firewall Alert): Styled with `shrink-0`. This forces the bottom elements to retain
 *   their exact size budget (e.g. padding/height) regardless of layout resizing, pinning them reliably to the bottom.
 */
import React from 'react';
import CrewInput from './CrewInput';
import CrewPost from './CrewPost';
import { CrewSignal as SignalType, AcolyteData } from '../../types';
import { ScoredMember } from './VanguardCarousel';

interface CrewSignalProps {
  signals: SignalType[];
  acolyte: AcolyteData | null;
  members: ScoredMember[];
  isInCrew: boolean;
  onPost: (content: string, isEnclave: boolean) => Promise<void>;
  onMatrixAction: (targetUid: string, action: string) => Promise<void>;
  isEmbassyMode?: boolean;
}

/**
 * CREW_SIGNAL - INTERLEAVED STREAM ENGINE
 * Logical Gate: Docked Members see Interleaved streams (Public + Private).
 * Physical Gating: EmbassyMode/Guests are blocked from Private/Enclave metadata.
 */
const CrewSignal: React.FC<CrewSignalProps> = ({ 
  signals, acolyte, members, isInCrew, onPost, onMatrixAction, isEmbassyMode 
}) => {
  const isArchitect = !!acolyte?.isArchitect;

  // LOGICAL_SIGNAL_FIREWALL: Merges Public and Enclave signals for docked acolytes.
  const visibleSignals = signals.filter(s => {
    // 1. EMBASSY_GATING: Total physical block for all private/enclave signals in scouting view.
    if (isEmbassyMode) {
      return !s.isEnclave && !s.isPrivate;
    }

    // 2. INTERLEAVED_STREAM: Architects and verified Unit Members receive the unified chronological feed.
    if (isArchitect || isInCrew) return true;
    
    // 3. GUEST_RESTRICTION: Non-members are restricted to strictly public signals.
    return !s.isEnclave && !s.isPrivate;
  });

  return (
    <div className="flex flex-col gap-2.5 h-full w-full font-mono relative">
      {/* 
        SIGNAL STREAM SCROLL PORT:
        - flex-1: Grows to swallow all remaining container space not occupied by the bottom bar.
        - overflow-y-auto: Enables scrolling within the bounded panel, keeping the panel container clean.
      */}
      <div className="flex-1 overflow-y-auto custom-scrollbar no-scrollbar pr-1.5 flex flex-col gap-2 pb-1">
        {visibleSignals.length === 0 ? (
          /* 
            EMPTY STATE LAYOUT:
            - flex-1: Expands to match parent's viewport completely.
            - justify-center & items-center: Perfect dynamic centering of "NO_SIGNALS" message 
              regardless of the exact container height.
          */
          <div className="flex-1 flex flex-col items-center justify-center opacity-15 py-8">
            <span className="text-3xl mb-1.5">📡</span>
            <span className="text-[10px] uppercase font-black tracking-widest">NO SIGNALS ACQUIRED</span>
          </div>
        ) : (
          visibleSignals.map(signal => {
            const member = members.find(m => m.uid === signal.uid);
            return (
              <CrewPost 
                key={signal.id} 
                post={signal} 
                viewer={acolyte} 
                targetMember={member}
                onAction={onMatrixAction}
              />
            );
          })
        )}
      </div>

      {/* INPUT CONSOLE: Only active for members/Architect (shrink-0 pins it to the bottom) */}
      {(isInCrew || isArchitect) && (
        <div className="shrink-0 border-t border-white/5 pt-3">
          <CrewInput 
            acolyte={acolyte} 
            onSend={onPost} 
          />
        </div>
      )}

      {/* FIREWALL NOTICE: Displayed when not in crew/architect (shrink-0 prevents crushing) */}
      {!isInCrew && !isArchitect && (
        <div className="shrink-0 bg-[#D32F2F]/10 border border-[#D32F2F] p-3 rounded-[8px] text-center shadow-[inset_0_0_10px_rgba(211,47,47,0.1)]">
          <p className="text-[9px] text-white font-black uppercase tracking-widest italic animate-pulse">
            {isEmbassyMode ? 'EMBASSY FIREWALL ACTIVE: INTERNAL CHANNELS LOCKED' : 'GUEST VIEW ACTIVE: ENCLAVE SIGNALS HIDDEN'}
          </p>
        </div>
      )}

      {/* DEEP EMBER RADIANCE */}
      <div className="fixed inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-[#800000]/20 to-transparent pointer-events-none -z-10 blur-[80px]" />
    </div>
  );
};

export default CrewSignal;