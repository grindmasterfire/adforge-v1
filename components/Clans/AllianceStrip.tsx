import React from 'react';
import { useBrain } from '../../logic/brainfile';
import { canClanAction } from '../../logic/clanPermissions';
import { runServerAction } from '../../logic/serverAction';
import { callFunction } from '../../logic/firebase';
// Clan governance routes to server-side Cloud Functions — never direct Firestore writes
import { ClanMember } from './constants';

interface AllianceStripProps {
  member: ClanMember;
  viewerWeight: number;
  viewerUid: string;
  isCapped: boolean;
  onAction: (targetUid: string, action: string, payload?: any) => void;
}

/**
 * AllianceStrip Component
 * 
 * Renders individual member rows within the Clan Alliance view.
 * All rank mutations and governance actions (rank bestowal, strip rank, resurrection, clan boot, mute/unmute)
 * are dispatched to server-side Cloud Functions or delegated via onAction.
 * Crucially, ALL security validation and actual database mutations are handled server-side — 
 * this component acts purely as a presentation and action dispatch layer.
 */
export const AllianceStrip: React.FC<AllianceStripProps> = ({ 
  member, 
  viewerWeight, 
  viewerUid,
  isCapped, 
  onAction,
}) => {
  // 1. RANK & STATUS EXTRACTION
  const rawRole = (member.clan_role || member.role || 'Acolyte').toUpperCase();
  const weight = member.weight || 10;
  
  // Clinical Rank Labels (Standardized)
  let displayRank = 'ACOLYTE'; 
  if (weight === 100 || rawRole === 'FOUNDER') displayRank = 'KING';
  else if (weight === 90 || rawRole === 'SERGEANT') displayRank = 'SERGEANT';
  else if (weight === 80 || rawRole === 'ADMIN') displayRank = 'ADMIN';
  else if (weight === 70 || rawRole === 'MOD' || rawRole === 'OFFICER') displayRank = 'MOD';
  
  /**
   * Vanguard Status: Checked across legacy field migration paths.
   * Multi-path checks are preserved because vanguard status might be stored under different
   * attributes (vanguard_rank, clan_role, isKnight, isBannerman) depending on the legacy write schema.
   */
  const isKnight = (member as any).vanguard_rank === 'KNIGHT' || (member as any).clan_role === 'Knight' || member.isKnight === true;
  const isBannerman = (member as any).vanguard_rank === 'BANNERMAN' || (member as any).clan_role === 'Bannerman' || member.isBannerman === true;
  
  const isAcolyte = displayRank === 'ACOLYTE';
  const isSergeant = displayRank === 'SERGEANT';
  const isKing = displayRank === 'KING';
  const isModmin = displayRank === 'MOD' || displayRank === 'ADMIN';
  
  const isBooted = (member as any).isBooted || false;
  const eternalHash = `#${member.uid.slice(0, 8).toUpperCase()}`;

  /**
   * JURISDICTION & IMMUNITY LOGIC:
   * Defines clear hierarchical gates for member actions:
   * - Mute Immunity: Knights, Bannermen, and Sergeants cannot be muted.
   * - Mute Access: Moderators (weight 70) and Knights (weight 60) can mute/unmute members.
   * - Promotion: Only Kings (weight 100) can promote Acolytes.
   * - Clan Boot: Restricts booting of King/Sergeant, and checks explicit weight thresholds (e.g. Admin can boot Acolyte).
   * - Strip Rank: Kings (weight 100) can strip MOD/ADMIN/SERGEANT ranks.
   */
  // Server-matching gates (logic/clanPermissions.ts mirrors clanAuthority/clanGovernance)
  const { acolyte: viewerProfile } = useBrain();
  const me = { role: viewerProfile?.role, clan_role: (viewerProfile as any)?.clan_role, isKnight: viewerProfile?.isKnight, isBannerman: viewerProfile?.isBannerman };
  const them = { role: member.role, clan_role: (member as any).clan_role === 'Member' ? null : (member as any).clan_role, isKnight, isBannerman };
  const notSelf = member.uid !== viewerUid;
  const isMuteImmune = !canClanAction(me, them, 'MUTE');
  const canMuteAction = notSelf && !isBooted && canClanAction(me, them, 'MUTE');
  const canPromote = notSelf && isAcolyte && !isBooted && canClanAction(me, them, 'BESTOW', 'Mod');
  const canBootFromClan = notSelf && !isBooted && canClanAction(me, them, 'BOOT');
  const canResurrect = isBooted && canClanAction(me, them, 'RESTORE');
  const canStripRank = notSelf && !isBooted && (isSergeant || isModmin) && canClanAction(me, them, 'BESTOW', 'Acolyte');

  /**
   * weight-to-color mapping used to style the visual weight representations of standard roles.
   */
  const getRankColor = () => {
    if (isKing) return 'text-[#FFD600]'; // Gold
    if (isSergeant) return 'text-[#D32F2F]'; // Red
    if (isModmin) return 'text-[#FF5E00]'; // Orange
    return 'text-white/75';
  };

  return (
    <div className={`bg-[#101014]/60 border border-[#D32F2F]/20 p-5 rounded-[12px] flex flex-col gap-3 transition-all hover:bg-[#16161E] group font-mono shadow-lg ${isBooted ? 'opacity-30 grayscale-[0.5]' : ''}`}>
      
      {/* IDENTITY NODE */}
      <div className="flex items-center gap-6 w-full">
        <div className={`w-12 h-12 rounded-full border flex items-center justify-center text-2xl transition-all ${
          isKnight 
            ? 'border-[#FFF200] shadow-[0_0_15px_rgba(255,242,0,0.3)] bg-[#FFF200]/5 text-[#FFF200]' 
            : isSergeant 
              ? 'border-[#D32F2F] bg-[#D32F2F]/5 text-[#D32F2F]'
              : 'border-white/10 text-white/75'
        }`}>
          {isKing ? '👑' : (isSergeant ? '🎖️' : (isModmin ? '🛡️' : '👤'))}
        </div>
        
        <div className="flex flex-col">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[13px] font-black text-white uppercase tracking-widest">{member.alias}</span>
            <div className="flex gap-1">
              {isKnight && <span title="Vanguard: Knight" className="text-sm">⚔️</span>}
              {isBannerman && <span title="Vanguard: Bannerman" className="text-sm">🚩</span>}
            </div>
            <span className="text-[10px] text-[#FAFAFA] font-black opacity-60 font-mono">{eternalHash}</span>
            {isBooted && <span className="text-[9px] bg-[#D32F2F] text-white px-2 py-0.5 rounded-[4px] font-black uppercase">Booted</span>}
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className={`text-[9px] font-black uppercase italic tracking-widest ${getRankColor()}`}>
              {displayRank}
            </span>
            <div className="w-1 h-1 bg-white/10 rounded-full" />
            <span className="text-[8px] text-white/60 uppercase font-black font-mono tracking-tighter">
              Power Redacted
            </span>
          </div>
        </div>
      </div>

      {/* 
        AUTHORITY MATRIX:
        Restructured to a full-width flex-wrap container below the identity block.
        At 375px the side-by-side layout exceeds viewport width when promote buttons are visible; 
        flex-col with wrapping ensures identity is always readable and buttons wrap cleanly below.
      */}
      <div className="flex flex-wrap gap-2 w-full pt-2 border-t border-white/5">
        {canResurrect && (
          <button
            onClick={async () => { await runServerAction('clanRestoreMember', { clanId: (member as any).clan_id, targetUid: member.uid }); }}
            className="px-6 py-2 bg-[#FFD600] text-black rounded-[8px] text-[10px] font-black uppercase transition-all shadow-[0_0_20px_rgba(255,214,0,0.3)] animate-pulse"
          >
            Resurrect
          </button>
        )}

        {canPromote && (
          <div className="flex gap-2 flex-wrap">
            <button
              disabled={isCapped}
              onClick={async () => { await runServerAction('clanBestowRank', { clanId: (member as any).clan_id, targetUid: member.uid, newRole: 'Mod' }); }}
              className="px-3 py-1.5 border border-[#FF5E00] text-[#FF5E00] rounded-[6px] text-[8px] font-black uppercase hover:bg-[#FF5E00] hover:text-white transition-all disabled:opacity-20"
            >
              Promote Mod
            </button>
            {canClanAction(me, them, 'BESTOW', 'Admin') && <button
              disabled={isCapped}
              onClick={async () => { await runServerAction('clanBestowRank', { clanId: (member as any).clan_id, targetUid: member.uid, newRole: 'Admin' }); }}
              className="px-3 py-1.5 border border-[#FFD600] text-[#FFD600] rounded-[6px] text-[8px] font-black uppercase hover:bg-[#FFD600] hover:text-black transition-all disabled:opacity-20"
            >
              Promote Admin
            </button>}
            {canClanAction(me, them, 'BESTOW', 'Sergeant') && <button
              onClick={async () => { await runServerAction('clanBestowRank', { clanId: (member as any).clan_id, targetUid: member.uid, newRole: 'Sergeant' }); }}
              className="px-3 py-1.5 border border-[#D32F2F] text-[#D32F2F] rounded-[6px] text-[8px] font-black uppercase hover:bg-[#D32F2F] hover:text-white transition-all"
            >
              Promote Sergeant
            </button>}
          </div>
        )}

        {!isBooted && canStripRank && (
          <button
            onClick={async () => { await runServerAction('clanBestowRank', { clanId: (member as any).clan_id, targetUid: member.uid, newRole: 'Acolyte' }); }}
            className="px-3 py-1.5 border border-[#D32F2F] text-[#FFD600] rounded-[6px] text-[8px] font-black uppercase hover:bg-[#D32F2F] hover:text-white transition-all"
          >
            Strip Rank
          </button>
        )}

        {!isBooted && canMuteAction && member.uid !== viewerUid && (
          <button 
            disabled={isMuteImmune}
            onClick={async () => { await runServerAction('clanMuteMember', { clanId: (member as any).clan_id, targetUid: member.uid }); }}
            className={`px-3 py-1.5 border rounded-[6px] text-[8px] font-black uppercase transition-all ${
              isMuteImmune
                ? 'opacity-20 border-white/5 text-white/60 cursor-not-allowed'
                : (member as any).isMuted 
                  ? 'bg-[#FFFF00] text-black border-[#FFFF00]' 
                  : 'border-white/10 text-white/75 hover:text-white'
            }`}
          >
            {(member as any).isMuted ? 'Unmute' : 'Mute'}
          </button>
        )}

        {canBootFromClan && (
           <button
             onClick={async () => { await runServerAction('clanBootMember', { clanId: (member as any).clan_id, targetUid: member.uid }); }}
             className="px-3 py-1.5 bg-[#D32F2F] text-[#FAFAFA] border border-[#D32F2F] hover:bg-white hover:text-[#D32F2F] rounded-[6px] text-[8px] font-black uppercase transition-all shadow-lg active:scale-95"
           >
             Remove from Clan
           </button>
        )}
      </div>
    </div>
  );
};