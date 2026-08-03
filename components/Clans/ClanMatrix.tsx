import React from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
// Clan governance routes to server-side Cloud Functions
import { ClanMember } from './constants';

interface ClanMatrixProps {
  viewer: ClanMember;
  target: ClanMember;
  isCapped: boolean;
  onAction: (targetUid: string, action: string, payload?: any) => void;
}

/**
 * ClanMatrix Component
 * 
 * Enforces the "takeover physics" and jurisdiction matrix across the federation.
 * Hierarchy weights used for authority verification:
 * - Founder: Weight 100
 * - Admin: Weight 80
 * - Mod / Sergeant: Weight 70
 * - Knight: Rank designation (vanguard status)
 * 
 * Jurisdiction Rules:
 * - Mute: Permitted for Knight or any user with weight >= 70.
 * - Bestow Rank: Permitted for Founder (weight 100) when officer ceiling is not met.
 * - Sever: Permitted for Admin/Founder+ (weight >= 80).
 * 
 * Takeover Physics:
 * - "CLAN_SEVER" severs the active alliance connection, removing the node from the federation grid
 *   while preserving the integrity of their underlying crew profile history.
 */
export const ClanMatrix: React.FC<ClanMatrixProps> = ({ viewer, target, isCapped, onAction }) => {
  const isCeilingMet = isCapped;
  
  // Jurisdiction checks
  const canBestow = viewer.weight === 100 && !isCeilingMet;
  const canMute = (viewer.clan_role === 'Knight' || viewer.weight >= 70);
  const canBoot = viewer.weight >= 80; // Admins/Founder+

  return (
    <div className="flex gap-2 font-mono">
      {canMute && (
        <button 
          onClick={async () => { const fn = httpsCallable(getFunctions(), 'clanMuteMember'); await fn({ clanId: (viewer as any).clan_id, targetUid: target.uid }); }}
          className="text-[8px] font-black border border-white/10 px-3 py-1 rounded-[4px] hover:bg-white/10 uppercase transition-all"
        >
          Mute
        </button>
      )}
      
      {canBestow && target.clan_role === 'Member' && (
        <button 
          onClick={async () => { const fn = httpsCallable(getFunctions(), 'clanBestowRank'); await fn({ clanId: (viewer as any).clan_id, targetUid: target.uid, newRole: 'Mod' }); }}
          className="text-[8px] font-black text-[#FFD700] border border-[#FFD700]/30 px-3 py-1 rounded-[4px] hover:bg-[#FFD700] hover:text-black uppercase transition-all"
        >
          Bestow Rank
        </button>
      )}

      {isCeilingMet && target.clan_role === 'Member' && (viewer.weight === 100) && (
        <button 
          disabled
          className="text-[8px] font-black text-[#FFD700] border border-[#FFD700]/10 px-3 py-1 rounded-[4px] opacity-40 uppercase cursor-not-allowed"
        >
          Quota reached
        </button>
      )}

      {canBoot && (
        <button 
          onClick={async () => { const fn = httpsCallable(getFunctions(), 'clanBootMember'); await fn({ clanId: (viewer as any).clan_id, targetUid: target.uid }); }}
          className="text-[8px] font-black text-[#D32F2F] border border-[#D32F2F]/30 px-3 py-1 rounded-[4px] hover:bg-[#D32F2F] hover:text-white uppercase transition-all"
        >
          Remove from Clan
        </button>
      )}
    </div>
  );
};
