/**
 * UNIT 18.0: GENERAL ROOM SHELL TEMPLATE
 * Protocol: Renders the active room wrapper with title and header navigation.
 * Updated: Mobile layout polish - Removed desktop max-width constraints on the inner main block and responsive desktop padding on the main tag.
 */
import React from 'react';
import { ViewState } from '../types';
import { useBrain } from '../logic/brainfile';

interface RoomShellProps {
  title: string;
  children?: React.ReactNode;
  // Hides the << back button (e.g. Breadloop theater, where leaving voids
  // a session whose 4-hour clock is already burned)
  lockBack?: boolean;
}

const RoomShell: React.FC<RoomShellProps> = ({ title, children, lockBack }) => {
  const { setView } = useBrain();

  return (
    <div className="flex flex-col h-full w-full bg-transparent overflow-hidden">
      <header className="h-14 flex-shrink-0 flex items-center justify-between px-6 border-b border-white/10 bg-[#101014]/90 backdrop-blur-2xl z-[200] relative print:hidden">
        {lockBack ? (
          <div className="w-12"></div>
        ) : (
          <button
            onClick={() => setView(ViewState.MAINNAV)}
            className="flex items-center justify-center w-12 h-8 border border-[#FFD700] text-[#FFD700] text-sm font-black hover:bg-[#FFD700] hover:text-[#101014] transition-all active:scale-95 shadow-[0_0_15px_rgba(255,215,0,0.2)] font-mono"
          >
            {"<<"}
          </button>
        )}
        
        <h2 className="text-xl font-black uppercase tracking-[0.25em] text-[#FFD700] font-mono">
          {title}
        </h2>

        <div className="w-12"></div>
      </header>

      {/* Mobile-only layout optimization: removed md:px-4 responsive padding block to enforce mobile-first standard padding spacing */}
      <main className="flex-1 overflow-y-auto px-1 pb-4 relative scroll-smooth [&::-webkit-scrollbar]:hidden scrollbar-none" style={{ scrollbarWidth: 'none' }}> {/* Scrollbar Hidden — Sprint 12 Day 2 */}
        {children ? (
          <div className="w-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 pt-8 print:hidden">
            {/* Mobile-first refinement: Removed desktop width constraints to avoid nested max-width limits and prevent child element clipping */}
            {children}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[50vh]">
            <div className="w-10 h-10 border-4 border-[#FFD700] border-t-transparent animate-spin mb-6"></div>
            {/* Copy pass: internal "NODE" identifier replaced with user-facing loading text */}
            <p className="text-[#FFD700] font-bold uppercase tracking-[0.5em] text-[10px] animate-pulse italic">
              Loading {title}...
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default RoomShell;