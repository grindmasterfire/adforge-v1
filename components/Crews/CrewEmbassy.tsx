import React, { useState } from 'react'; // Inline comment: React core library imports
import RoomShell from '../RoomShell'; // Inline comment: Page shell layout container component
import { ZenithHUD, CharterModal } from './CrewHero'; // Inline comment: Tactical dashboard header and charter pop-up modal
import CrewSignal from './CrewSignal'; // Inline comment: Real-time broadcast signal component
import CrewApply from './CrewApply'; // Inline comment: Application submission form component
import { RegistryCrew } from './constants';
import { useCrewRealtimeData } from './crewFirestore'; // Inline comment: Strict type contract definitions for crew objects

interface CrewEmbassyProps { // Inline comment: Interface defining contract for the Embassy workstation component
  currentCrewData: RegistryCrew; // Inline comment: The selected crew data from the registry
  acolyte: any; // Inline comment: Current user's authenticated profile data
  signalsList: any[]; // Inline comment: Reactive live broadcast signal streams
  membersList: any[]; // Inline comment: Member profiles active within this target unit
  postSignal: (content: string, isPrivate: boolean, isEnclave: boolean) => void; // Inline comment: Action to broadcast signal
  matrixAction: (targetUid: string, actionType: string, payload?: any) => Promise<any>; // Inline comment: General action router — uid FIRST, action second (matches socialSlice.tsx signature)
  applyToCrew: (crewId: string, statement: string) => Promise<any>; // Inline comment: Submission handler for applications
  onBack: () => void; // Inline comment: Return to main registry callback
} // Inline comment: End of props interface definition

export const CrewEmbassy: React.FC<CrewEmbassyProps> = ({ // Inline comment: Main visual container for embassy mode
  currentCrewData, // Inline comment: Selected crew metadata
  acolyte, // Inline comment: Authenticated viewer context
  signalsList: _viewerSignals, // the viewer's own crew feed — not shown here
  membersList: _viewerMembers,
  postSignal, // Inline comment: Signal post function mapping
  matrixAction, // Inline comment: Action matrix function mapping
  applyToCrew, // Inline comment: Backend connection mapping
  onBack, // Inline comment: Return path mapping
}) => { // Inline comment: End of destructuring assignment
  // The embassy shows the crew being visited, not the viewer's own crew
  const { signalsList, membersList } = useCrewRealtimeData(currentCrewData?.id || null);
  const [embassyTab, setEmbassyTab] = useState<'SIGNAL' | 'APPLY'>('SIGNAL'); // Inline comment: Keep tab status encapsulated locally
  const [showCharter, setShowCharter] = useState(false); // Inline comment: Keep charter modal visibility status local
  const [isApplying, setIsApplying] = useState(false); // Inline comment: Secure submission lock state variable

  const handleApply = async (statement: string) => { // Inline comment: Encapsulated submission logic
    if (!statement.trim()) return; // Inline comment: Disallow empty space applications
    setIsApplying(true); // Inline comment: Turn on spinner/busy block
    try { // Inline comment: Safeguard server mutations
      await applyToCrew(currentCrewData.id, statement); // Inline comment: Transmit data packets to Firestore
      alert("APPLICATION TRANSMITTED TO UNIT ENCLAVE"); // Inline comment: Alert user of transmission success
      setEmbassyTab('SIGNAL'); // Inline comment: Flip view back to default signals
    } finally { // Inline comment: Execution wrap-up block
      setIsApplying(false); // Inline comment: Release button busy status lock
    } // Inline comment: End of try-finally loop
  }; // Inline comment: End of submission logic

  return ( // Inline comment: Virtual DOM return statement
    <RoomShell title="UNIT EMBASSY"> {/* Inline comment: Setup tactical title header */}
      <div className="font-mono text-white flex flex-col h-full w-full space-y-4 pb-24 relative"> {/* Inline comment: Full bleed panel wrapper */}
        <div className="flex justify-between items-center bg-black/40 border border-white/5 p-3 rounded-[8px] w-full"> {/* Inline comment: Navigation strip */}
          <button onClick={onBack} className="text-[#FFD700] font-black uppercase text-[9px] tracking-widest hover:underline"> {/* Inline comment: Escape button */}
            {"<< BACK TO REGISTRY"} {/* Inline comment: Backwards nav arrow string */}
          </button> {/* Inline comment: End of escape button */}
          <div className="flex items-center gap-2"> {/* Inline comment: Top-right visual block wrapper */}
             <button onClick={() => setEmbassyTab('APPLY')} className="bg-[#FFD700] text-black px-3 py-1.5 text-[8px] font-black uppercase tracking-widest rounded-[6px] hover:bg-white shadow-[0_0_15px_rgba(255,215,0,0.2)]"> {/* Inline comment: Jump to form */}
               SUBMIT APPLICATION {/* Inline comment: Call to action title text */}
             </button> {/* Inline comment: End form routing button */}
          </div> {/* Inline comment: End of top-right visual wrapper */}
        </div> {/* Inline comment: End of navigation strip container */}
        <ZenithHUD data={currentCrewData} onShowCharter={() => setShowCharter(true)} isEmbassyMode={true} /> {/* Inline comment: Render crew HUD block */}
        <div className="w-full flex border-b border-white/5 bg-black/20 rounded-[8px] overflow-hidden"> {/* Inline comment: Tab choices row */}
          {(['SIGNAL', 'APPLY'] as const).map(t => ( // Inline comment: Iteration on visual sub-options
            <button // Inline comment: Option button element
              key={t} // Inline comment: Iteration identifier key
              onClick={() => setEmbassyTab(t)} // Inline comment: Tab trigger update mapping
              className={`flex-1 py-3 text-[9px] font-black uppercase tracking-[0.2em] transition-all ${embassyTab === t ? 'bg-[#FFD700] text-black' : 'text-white/75 hover:text-white'}`} // Inline comment: Visual theme state mapping
            > {/* Inline comment: End of options button definition */}
              {t} {/* Inline comment: Active type label representation */}
            </button> // Inline comment: End option button
          ))} {/* Inline comment: End options loop */}
        </div> {/* Inline comment: End tab choices row container */}
        <div className="w-full"> {/* Inline comment: Viewport mount wrapper */}
          {embassyTab === 'SIGNAL' ? ( // Inline comment: Conditional check on active sub-view
            <div className="bg-black/60 border border-white/10 rounded-[8px] p-4 shadow-2xl backdrop-blur-3xl h-[280px] flex flex-col w-full"> {/* Inline comment: Signal list wrapper */}
              <CrewSignal // Inline comment: Mount real-time broadcast engine
                signals={signalsList} // Inline comment: Sync signals stream
                acolyte={acolyte} // Inline comment: Viewer credentials
                members={membersList} // Inline comment: Sync members profiles
                isInCrew={false} // Inline comment: Lock private channels out
                onPost={(content, isEnclave) => postSignal(content, false, isEnclave)} // Inline comment: Action mapping handler
                onMatrixAction={matrixAction} // Inline comment: Action dispatcher mapping
                isEmbassyMode={true} // Inline comment: Declare mode to component
              /> {/* Inline comment: End of broadcast engine */}
            </div> // Inline comment: End of signal list wrapper
          ) : ( // Inline comment: Else mount application form view
            <div className="bg-[#16161E] border-2 border-[#FFD700]/30 p-4 rounded-[8px] shadow-2xl w-full"> {/* Inline comment: Form layout wrapper */}
              <CrewApply acolyte={acolyte} onApply={handleApply} isApplying={isApplying} /> {/* Inline comment: Render form component */}
            </div> // Inline comment: End form layout wrapper
          )} {/* Inline comment: End of viewport conditional switch */}
        </div> {/* Inline comment: End of viewport mount container */}
        {showCharter && <CharterModal manifesto={currentCrewData.manifesto} onClose={() => setShowCharter(false)} />} {/* Inline comment: Conditional charter modal overlay */}
      </div> {/* Inline comment: End of full bleed panel container */}
    </RoomShell> // Inline comment: End of room page shell container
  ); // Inline comment: End of virtual DOM return statement
}; // Inline comment: End of CrewEmbassy main workstation component
