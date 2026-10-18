import React, { useState } from 'react';
import RoomShell from './RoomShell';
import { useBrain } from '../logic/brainfile';
import { ViewState } from '../types';
import WorldHubGatekeeper from './WorldWall/organisms/WorldHubGatekeeper';
import StandingsLedger from './WorldWall/organisms/StandingsLedger';
import BoardIndex from './WorldWall/organisms/BoardIndex';
import ThreadEngine from './WorldWall/organisms/ThreadEngine';
import MyActivity from './WorldWall/organisms/MyActivity';
import { Board } from '../constants/worldWallData';
// Import standard document referencing and property updater from Firebase SDK
import { doc, updateDoc } from '@firebase/firestore';
// Import Firestore engine, centralized error reporter, and transaction type definitions
import { db, handleFirestoreError, OperationType } from '../logic/firebase';

/**
 * WORLDWALL - THE STANDARDS HUB
 * Clean Steel Refactor: Ticker noise terminated.
 * Focus: High-fidelity navigation and forensic registries.
 */
const Worldwall: React.FC = () => {
  const { setView, acolyte } = useBrain();
  const [tab, setTab] = useState<'BOARDS' | 'STANDINGS' | 'ACTIVITY'>('BOARDS');
  const [board, setBoard] = useState<Board | null>(null);
  const [signed, setSigned] = useState(false);

  // Implement the Firestore persist handler for gatekeeper confirmation click
  const handleAccept = async () => {
    // Elevate local component state immediately for lag-free visual transition
    setSigned(true);
    // Guarantee user record presence before dispatching database network queries
    if (acolyte?.uid) {
      try {
        // Dispatch document update to set world_wall_signed true persistently
        await updateDoc(doc(db, "users", acolyte.uid), { world_wall_signed: true });
      } catch (error) {
        // Direct any permission/quota errors to the central tracking registry
        handleFirestoreError(error, OperationType.UPDATE, `users/${acolyte.uid}`);
      }
    }
  };

  // Evaluate whether the user has signed locally for this session (Sprint 12 Day 2 — Show gate keeper on every visit)
  const isSigned = signed;

  if (!isSigned) return <WorldHubGatekeeper onAccept={handleAccept} onExit={() => setView(ViewState.MAINNAV)} />;
  if (board) return <RoomShell title={board.id}><ThreadEngine board={board} onBack={() => setBoard(null)} /></RoomShell>;

  return (
    <RoomShell title="WORLD HUB">
      <div className="flex flex-col animate-in fade-in duration-500">
        {/* CLINICAL NAVIGATION SWITCHBOARD */}
        <div className="flex border border-[#D32F2F] bg-[#101014]/60 backdrop-blur-md sticky top-0 z-[100] rounded-[12px] overflow-hidden mb-6">
          {(['BOARDS', 'STANDINGS', 'ACTIVITY'] as const).map((t) => (
            <button 
              key={t} 
              onClick={() => setTab(t)} 
              className={`flex-1 py-5 text-[10px] font-black uppercase tracking-[0.4em] transition-all ${tab === t ? 'bg-[#D32F2F] text-white shadow-xl' : 'text-white/65 hover:text-white hover:bg-white/5'}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="px-2 pb-32">
          {tab === 'BOARDS' ? (
            <BoardIndex onBoardClick={setBoard} />
          ) : tab === 'STANDINGS' ? (
            <StandingsLedger />
          ) : (
            <MyActivity />
          )}
        </div>
      </div>
    </RoomShell>
  );
};

export default Worldwall;