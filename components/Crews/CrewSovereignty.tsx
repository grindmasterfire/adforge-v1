import React from 'react';
import SovereigntyDeed from './SovereigntyDeed';
import SovereigntyAbdication from './SovereigntyAbdication';
import SovereigntyDissolution from './SovereigntyDissolution';
import { RegistryCrew } from './constants';
import { ScoredMember } from './VanguardCarousel';

interface CrewSovereigntyProps {
  viewerWeight: number;
  viewerUid: string;
  crew: RegistryCrew;
  members: ScoredMember[];
  isArchitect: boolean;
  onInitiateHandshake: (recipientUid: string) => void;
  onSealDeed: () => void;
  onCancelHandshake: () => void;
  onInitiateDissolution: () => void;
  onAbortDissolution: () => void;
  postSignal: (content: string, isPrivate: boolean, isEnclave: boolean) => Promise<void>;
}

/**
 * CREW_SOVEREIGNTY_TAB
 * Gated coordination node for Unit Ownership.
 * Verified: Admins/Sergeants barred via viewerWeight === 100 check.
 */
const CrewSovereignty: React.FC<CrewSovereigntyProps> = (props) => {
  const { viewerWeight, viewerUid, crew, members, isArchitect } = props;

  // KING_RANK_GATE: Physically bar anyone below Rank 100
  if (viewerWeight < 100 && !isArchitect) {
    return (
      <div className="flex flex-col items-center justify-center py-10 bg-black/80 border border-[#D32F2F] rounded-[8px] shadow-lg animate-in fade-in zoom-in-95 duration-500">
        <div className="text-4xl mb-4 animate-pulse">👑</div>
        <h3 className="text-sm font-black text-[#D32F2F] uppercase tracking-widest mb-1 text-center px-4">SOVEREIGN_GATE_LOCKED</h3>
        <p className="text-white/65 font-mono text-[9px] uppercase tracking-wider text-center px-4">RANK_100_REQUIRED_FOR_ENTRY</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-12 animate-in fade-in slide-in-from-bottom-5 duration-700 pb-32">
      <section className="flex flex-col gap-4">
        <h4 className="text-[11px] font-black text-white/65 uppercase tracking-[0.6em] px-2 italic">VALIDATED_UNIT_DEED</h4>
        <SovereigntyDeed crew={crew} />
      </section>

      <section className="flex flex-col gap-4">
        <h4 className="text-[11px] font-black text-white/65 uppercase tracking-[0.6em] px-2 italic">TRANSFER_OF_SOVEREIGNTY</h4>
        <SovereigntyAbdication 
          members={members}
          handshakeStatus={crew.handshake_status}
          onInitiate={props.onInitiateHandshake}
          onSeal={props.onSealDeed}
          onCancel={props.onCancelHandshake}
          postSignal={props.postSignal}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h4 className="text-[11px] font-black text-white/65 uppercase tracking-[0.6em] px-2 italic">UNIT_DECOMMISSIONING</h4>
        <SovereigntyDissolution 
          isArchitect={isArchitect}
          dissolutionExpiry={crew.dissolution_expiry ? crew.dissolution_expiry.toMillis() : null}
          onInitiate={props.onInitiateDissolution}
          onAbort={props.onAbortDissolution}
          originalFounderId={crew.founder_id}
          viewerUid={viewerUid}
        />
      </section>

      {/* RADIANCE GLOW: SOVEREIGN GOLD */}
      <div className="fixed inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-[#FFD700]/5 to-transparent pointer-events-none -z-10 blur-[120px]" />
    </div>
  );
};

export default CrewSovereignty;