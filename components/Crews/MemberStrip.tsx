import React from 'react';
import { ScoredMember } from './VanguardCarousel';
import { ROLE_WEIGHTS } from '../../logic/physics';

interface MemberStripProps {
  member: ScoredMember;
  viewerWeight: number;
  viewerUid: string;
  isKing: boolean;
  onMatrixAction: (targetUid: string, action: string, payload?: any) => void;
}

/**
 * MEMBER_STRIP - HARDENED ENFORCEMENT MATRIX
 * Solder: Resurrection Veto strictly gated to Weight 90+.
 * Visual: Erosion Active pulse for 31-day inactive nodes.
 */
export const MemberStrip: React.FC<MemberStripProps> = ({ 
  member, viewerWeight, viewerUid, isKing, onMatrixAction 
}) => {
  const isTargetInactive = member.inactiveDays >= 31;
  const isTargetKing = member.weight === ROLE_WEIGHTS.Founder;
  const isTargetSergeant = member.weight === ROLE_WEIGHTS.Sergeant;
  const isTargetBaron = member.weight === ROLE_WEIGHTS.Knight || member.weight === ROLE_WEIGHTS.Bannerman;
  
  const isMuteImmune = (isTargetSergeant || isTargetBaron) && !isTargetInactive;
  const isHardenedImmune = (isTargetSergeant || isTargetKing) && !isTargetInactive;

  const canSummon = (viewerWeight >= ROLE_WEIGHTS.Mod) && (member.weight < ROLE_WEIGHTS.Mod) && member.uid !== viewerUid;
  const canBoot = !isTargetKing && member.uid !== viewerUid && (
    (viewerWeight === ROLE_WEIGHTS.Admin && member.weight === ROLE_WEIGHTS.Acolyte) || 
    (viewerWeight === ROLE_WEIGHTS.Founder && (member.weight < ROLE_WEIGHTS.Sergeant || isTargetInactive))
  );
  const canBan = (viewerWeight === ROLE_WEIGHTS.Founder) && !isTargetKing && member.uid !== viewerUid && (member.weight < ROLE_WEIGHTS.Sergeant || isTargetInactive);
  const canMute = (viewerWeight >= ROLE_WEIGHTS.Mod || viewerWeight === ROLE_WEIGHTS.Knight) && member.uid !== viewerUid && (isTargetKing || !isMuteImmune);
  const canStripRank = (viewerWeight === ROLE_WEIGHTS.Founder) && ['Sergeant', 'Admin', 'Mod'].includes(member.role);

  let rankColor = "text-white/60";
  if (isTargetKing) rankColor = "text-[#FFD700]";
  else if (member.role === 'Sergeant') rankColor = "text-[#D32F2F]";
  else if (['Admin', 'Mod'].includes(member.role)) rankColor = "text-[#FF5E00]";
  else if (member.role === 'Knight') rankColor = "text-[#FFFF00]";
  else if (member.role === 'Bannerman') rankColor = "text-white";

  const iconColor = isTargetInactive ? "border-[#D32F2F] text-[#D32F2F] animate-pulse shadow-[0_0_15px_#D32F2F]" : 
    (member.vanguardType === 'KNIGHT' ? 'border-[#FFFF00] text-[#FFFF00]' : 
    (member.vanguardType === 'BANNERMAN' ? 'border-white text-white' : 'border-white/10'));

  return (
    <div className={`bg-black/40 border border-white/5 p-3 rounded-[8px] flex flex-col transition-all gap-3 hover:bg-white/5 font-mono ${member.isBooted ? 'opacity-30' : ''}`}>
       <div className="flex items-center gap-3.5 w-full">
          <div className={`w-10 h-10 rounded-full border flex items-center justify-center text-lg shadow-md transition-colors shrink-0 ${iconColor}`}>
             {member.vanguardType === 'KNIGHT' ? '⚔️' : (member.vanguardType === 'BANNERMAN' ? '🚩' : '👤')}
          </div>
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
             <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-sm font-black uppercase tracking-wider truncate ${rankColor}`}>{member.alias}</span>
                {isTargetInactive && <span className="text-[7px] bg-[#D32F2F] text-white px-1.5 py-0.5 font-black uppercase rounded shadow animate-pulse font-mono">EROSION ACTIVE</span>}
             </div>
             <div className="flex items-center gap-2.5 flex-wrap">
                <span className={`text-[9px] uppercase font-black tracking-wider ${rankColor}`}>{member.role}</span>
                {member.isVanguard && (
                  <>
                    <span className="text-white/20 text-[9px] font-mono">•</span>
                    <span className="text-[9px] text-white/40 uppercase font-black italic">{member.vanguardType}</span>
                  </>
                )}
                <span className="text-white/20 text-[9px] font-mono">•</span>
                <span className="text-[9px] text-white/40 uppercase font-black font-mono">
                  POWER: <span className="text-[#FFD700]">{member.power.toLocaleString()}</span>
                </span>
             </div>
          </div>
       </div>

       <div className="flex flex-wrap items-center gap-2 justify-start w-full border-t border-white/5 pt-2.5">
          {!member.isBooted ? (
            <>
              {isKing && member.uid !== viewerUid && (
                <div className="flex flex-wrap gap-1.5">
                  {member.role === 'Acolyte' && (
                    <>
                      <button onClick={() => onMatrixAction(member.uid, 'BESTOW_RANK', { newRole: 'Mod' })} className="border border-[#FF5E00] text-[#FF5E00] px-2 py-1 rounded-[4px] text-[8px] font-black hover:bg-[#FF5E00] hover:text-white transition-all uppercase shadow">BESTOW MOD</button>
                      <button onClick={() => onMatrixAction(member.uid, 'BESTOW_RANK', { newRole: 'Admin' })} className="border border-[#FFD700] text-[#FFD700] px-2 py-1 rounded-[4px] text-[8px] font-black hover:bg-[#FFD700] hover:text-black transition-all uppercase shadow">BESTOW ADMIN</button>
                      <button onClick={() => onMatrixAction(member.uid, 'BESTOW_RANK', { newRole: 'Sergeant' })} className="border border-[#D32F2F] text-[#D32F2F] px-2 py-1 rounded-[4px] text-[8px] font-black hover:bg-[#D32F2F] hover:text-white transition-all uppercase shadow">BESTOW SERG</button>
                    </>
                  )}
                  {canStripRank && (
                    <button onClick={() => onMatrixAction(member.uid, 'BESTOW_RANK', { newRole: 'Acolyte' })} className="text-[#D32F2F] text-[8px] font-black uppercase border border-[#D32F2F]/40 px-2 py-1 rounded hover:bg-[#D32F2F] hover:text-white">STRIP RANK</button>
                  )}
                  {canBan && (
                    <button onClick={() => onMatrixAction(member.uid, 'BAN')} className="text-[#D32F2F] hover:text-white transition-colors text-[8px] uppercase font-black tracking-wider border border-[#D32F2F]/40 px-2 py-1 rounded hover:bg-[#D32F2F] shadow">BAN</button>
                  )}
                </div>
              )}
              {canMute && (
                <button 
                  onClick={() => onMatrixAction(member.uid, member.isMuted ? 'UNMUTE' : 'MUTE')} 
                  className={`px-2 py-1 rounded-[4px] text-[7px] font-black uppercase transition-all ${
                    member.isMuted ? 'bg-[#FFFF00] text-black shadow-[0_0_10px_rgba(255,255,0,0.2)]' : 'text-white/40 border border-white/10 hover:text-[#FFFF00]'
                  }`}
                >
                  {member.isMuted ? 'UNMUTE' : 'MUTE'}
                </button>
              )}
              <div className="flex flex-wrap gap-1.5">
                {canSummon && (
                  <button onClick={() => onMatrixAction(member.uid, 'SUMMONS')} className="text-[#FF5E00] text-[8px] uppercase font-black border border-[#FF5E00]/30 px-2 py-1 rounded hover:bg-[#FF5E00] hover:text-white transition-all shadow">SUMMONS</button>
                )}
                {canBoot && (
                  <button onClick={() => onMatrixAction(member.uid, 'BOOT')} className="text-white/20 hover:text-[#D32F2F] transition-colors text-[8px] uppercase font-black tracking-wider hover:border-[#D32F2F] border border-transparent px-2 py-1">BOOT</button>
                )}
              </div>
            </>
          ) : (
            /* RESURRECTION VETO: HARD-GATED TO KINGS (100) AND SERGEANTS (90) */
            (viewerWeight >= 90) && (
              <button 
                onClick={() => onMatrixAction(member.uid, 'RESTORE')} 
                className="bg-[#FFD700] text-black w-full py-2 rounded-[6px] text-[9px] font-black hover:bg-white transition-all uppercase shadow-[0_0_20px_rgba(255,215,0,0.2)] animate-pulse"
              >
                EXECUTE RESURRECTION
              </button>
            )
          )}
       </div>
    </div>
  );
};