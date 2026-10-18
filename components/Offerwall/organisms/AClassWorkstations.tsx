import React from 'react';
import { auth } from '../../../logic/firebase';

// AdGem publisher App ID for this integration (public identifier, not a secret).
const ADGEM_APP_ID = '33142';

/**
 * A_CLASS_SPONSORS
 * Live AdGem offerwall embed. Replaces the prior mock sponsor-card grid
 * (AdGate/RevU/OfferToro/Loot/BitLabs/MM_Wall placeholders) with a direct
 * iframe into AdGem's hosted wall, scoped to the authenticated player via
 * the playerid query param so AdGem's postback can attribute the reward.
 * Mobile-only layout — no responsive breakpoints.
 */
const AClassWorkstations: React.FC = () => {
  const uid = auth.currentUser?.uid;
  const wallUrl = `https://adunits.adgem.com/wall?appid=${ADGEM_APP_ID}&playerid=${uid}`;

  return (
    <section className="flex flex-col gap-4 font-mono h-full">
      <div className="flex items-center gap-3 px-2">
        <h4 className="text-[14px] font-black uppercase tracking-[0.5em] text-white/75 italic">A-CLASS SPONSORS</h4>
      </div>

      <div className="flex-1 min-h-[600px] rounded-[12px] overflow-hidden border border-[#D32F2F]/40 shadow-2xl bg-[#16161E]/90">
        {uid ? (
          <iframe
            src={wallUrl}
            title="AdGem Offerwall"
            className="w-full h-full min-h-[600px] border-0"
            allow="fullscreen"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-white/75 text-[10px] font-black uppercase tracking-widest">
            AUTHENTICATING ACOLYTE UPLINK...
          </div>
        )}
      </div>
    </section>
  );
};

export default AClassWorkstations;
