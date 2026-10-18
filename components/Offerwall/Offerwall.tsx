import React, { useState } from 'react';
import RoomShell from '../RoomShell';
import { useBrain } from '../../logic/brainfile';
import SClassExtraction from './organisms/SClassExtraction';
import AClassWorkstations from './organisms/AClassWorkstations';
import BClassOutpost from './BClassOutpost';
import ProductionPhysics from './organisms/ProductionPhysics';

type OfferwallTab = 'S-CLASS' | 'A-CLASS' | 'B-CLASS';

/**
 * OFFERWALL_SWITCHBOARD - THE BRIDGE REFACTOR
 * Role: Unified sponsor navigation gate.
 * Updated: Mobile layout polish - Removed legacy desktop width constraints. Sprint 14 physics spacing fix.
 */
const Offerwall: React.FC = () => {
  const { acolyte } = useBrain();
  // Opens on A-Class: it is the live wall (S-Class networks are still pending approval)
  const [activeTab, setActiveTab] = useState<OfferwallTab>('A-CLASS');

  const tabs: OfferwallTab[] = ['S-CLASS', 'A-CLASS', 'B-CLASS'];

  return (
    <RoomShell title="OFFERWALL">
      {/* Mobile-only layout optimization: removed legacy desktop max-width and sm px override */}
      <div className="font-mono text-white flex flex-col h-full w-full pb-8 pt-4 px-4"> {/* Compact bottom spacing - Sprint 14 */}
        
        {/* THE BRIDGE NAVIGATION */}
        <div className="flex border border-white/10 bg-[#101014]/60 backdrop-blur-md rounded-[12px] overflow-hidden mb-12 shrink-0 shadow-2xl">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`flex-1 py-2 px-3 text-xs font-black uppercase tracking-wider transition-all ${ /* Compact, unobtrusive tabs */
                activeTab === t 
                ? 'bg-[#FFD600] text-black shadow-[0_0_30px_rgba(255,214,0,0.2)]' 
                : 'text-white/65 hover:text-white hover:bg-white/5'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* VIEWPORT SOLDER */}
        <div className="flex flex-col gap-6 animate-in fade-in duration-500 flex-1"> {/* Tightened gap under active tab content - Sprint 14 */}
          {activeTab === 'S-CLASS' && <SClassExtraction />}
          {activeTab === 'A-CLASS' && <AClassWorkstations />}
          {activeTab === 'B-CLASS' && <BClassOutpost acolyte={acolyte} />}

          {/* PERSISTENT FOOTER: THE PRODUCTION PHYSICS */}
          <ProductionPhysics />
        </div>

      </div>
    </RoomShell>
  );
};

export default Offerwall;