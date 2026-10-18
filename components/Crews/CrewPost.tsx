import React, { useState } from 'react';
import { CrewSignal, AcolyteData } from '../../types';
import { ScoredMember } from './VanguardCarousel';
import { canCrewAction } from '../../logic/crewPermissions';

interface CrewPostProps {
  post: CrewSignal;
  viewer: AcolyteData | null;
  targetMember?: ScoredMember;
  onAction: (targetUid: string, action: string) => void;
}

/**
 * CREW_POST - FINAL AUDIT (06/06)
 * Verified: Rank Color Law enforced (Gold for Kings, Red for Sergeants).
 * Verified: Immunity Logic for high-rank targets.
 */
const CrewPost: React.FC<CrewPostProps> = ({ post, viewer, targetMember, onAction }) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isPrivate = post.isEnclave || post.isPrivate;
  const hashDisplay = post.uid.slice(0, 8).toUpperCase();

  // RANK_COLOR_LAW: Hard-coded logic for visual hierarchy
  const getRankColor = () => {
    if (targetMember?.role === 'Founder' || targetMember?.role === 'Co-Founder') return 'text-[#FFD700]'; // Gold
    if (targetMember?.role === 'Sergeant') return 'text-[#D32F2F]'; // Red
    if (targetMember?.role === 'Admin') return 'text-[#FF5E00]'; // Orange
    if (targetMember?.role === 'Mod') return 'text-[#FFFF00]'; // Yellow
    return 'text-white/60';
  };

  // IMMUINITY_LOGIC: Sergeants and Vanguards cannot be BOOTED/BANNED by Mods/Admins
  const isImmune = targetMember && (targetMember.weight >= 90 || targetMember.isVanguard);

  // Same law as the server (logic/crewPermissions.ts): only show what will be accepted
  const me = { role: viewer?.role, isKnight: viewer?.isKnight };
  const target = { role: targetMember?.role };
  const canSummons = !!targetMember && canCrewAction(me, target, 'SUMMONS');
  const canBan = !!targetMember && canCrewAction(me, target, 'BAN');
  const muteAction = targetMember?.isMuted ? 'UNMUTE' : 'MUTE';
  const canMute = !!targetMember && canCrewAction(me, target, muteAction);
  const canBoot = !!targetMember && canCrewAction(me, target, 'BOOT');

  return (
    <div className={`relative bg-black/60 backdrop-blur-md border rounded-[12px] p-5 flex flex-col gap-4 font-mono transition-all hover:bg-white/[0.02] ${
      isPrivate ? 'border-l-4 border-l-[#D32F2F] border-white/5 shadow-[0_0_15px_rgba(211,47,47,0.05)]' : 'border-white/5'
    }`}>
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDrawerOpen(!drawerOpen)}
            className={`text-[11px] font-black uppercase tracking-widest hover:underline ${getRankColor()}`}
          >
            {post.author}
          </button>
          <span className="text-[8px] text-white/60">#{hashDisplay}</span>
          <div className="flex gap-1 items-center">
            {targetMember?.isVanguard && (
              <span className="text-[10px]" title={targetMember.vanguardType}>
                {targetMember.vanguardType === 'KNIGHT' ? '⚔️' : '🚩'}
              </span>
            )}
            {targetMember?.power && targetMember.power > 1000000 && (
              <span className="text-[10px] animate-pulse" title="Top 100">🔥</span>
            )}
          </div>
        </div>
        <span className="text-[8px] text-white/10 uppercase italic">
          {new Date(post.timestamp).toLocaleTimeString()}
        </span>
      </div>

      <p className="text-[12px] text-white/80 leading-relaxed uppercase tracking-wider">
        {post.content}
      </p>

      {/* ENFORCEMENT MATRIX: ACTION DRAWER */}
      {drawerOpen && viewer?.uid !== post.uid && (
        <div className="absolute top-12 left-5 z-50 bg-[#101014] border border-[#FFD700]/30 p-2 rounded-[8px] flex flex-col gap-1 shadow-[0_0_80px_rgba(0,0,0,0.8)] animate-in fade-in zoom-in-95 duration-200">
          {canSummons && (
            <button 
              onClick={() => { onAction(post.uid, 'SUMMONS'); setDrawerOpen(false); }}
              className="text-[8px] font-black text-white hover:bg-[#FFD700] hover:text-black p-2 rounded uppercase tracking-widest transition-all"
            >
              SUMMONS
            </button>
          )}
          {canMute && (
            <button 
              onClick={() => { onAction(post.uid, muteAction); setDrawerOpen(false); }}
              className="text-[8px] font-black text-white hover:bg-[#FFFF00] hover:text-black p-2 rounded uppercase tracking-widest transition-all"
            >
              {muteAction}
            </button>
          )}
          {canBoot && (
            <button 
              onClick={() => { onAction(post.uid, 'BOOT'); setDrawerOpen(false); }}
              className="text-[8px] font-black text-[#FF5E00] hover:bg-[#FF5E00] hover:text-white p-2 rounded uppercase tracking-widest transition-all"
            >
              BOOT
            </button>
          )}
          {canBan && (
            <button 
              onClick={() => { onAction(post.uid, 'BAN'); setDrawerOpen(false); }}
              className="text-[8px] font-black text-[#D32F2F] hover:bg-[#D32F2F] hover:text-white p-2 rounded uppercase tracking-widest transition-all"
            >
              BAN
            </button>
          )}
          <button 
            onClick={() => setDrawerOpen(false)}
            className="text-[7px] text-white/60 p-2 uppercase italic text-center"
          >
            CLOSE DRAWER
          </button>
        </div>
      )}
    </div>
  );
};

export default CrewPost;