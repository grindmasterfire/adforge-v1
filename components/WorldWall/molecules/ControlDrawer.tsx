import React, { useState, useEffect } from 'react';
import { AcolyteData } from '../../../types';
import { getRoleWeight } from '../../../logic/physics';

interface ControlDrawerProps {
  target: { uid: string; alias: string; hash: string; role: string; isKnight?: boolean; isBannerman?: boolean };
  viewer: AcolyteData | null;
  onAction: (uid: string, action: string) => void;
  onClose: () => void;
}

// Canon Check (Weighted Justice System, God Prompt 12): FLAG_POST moved to Shelf 02's Signal Firewall, making it accessible to all rank weights.
const ControlDrawer: React.FC<ControlDrawerProps> = ({ target, viewer, onAction, onClose }) => {
  const [bumpTimer, setBumpTimer] = useState<number>(0);
  
  let roleW = getRoleWeight(viewer?.role || '');
  if (roleW === 10) {
    if (viewer?.isKnight) roleW = 60;
    else if (viewer?.isBannerman) roleW = 50;
  }
  const viewerWeight = roleW;
  const isElite = viewerWeight >= 60;
  const cooldownMin = isElite ? 10 : 60;

  useEffect(() => {
    const update = () => {
      // last_bump_at is a server Timestamp; older docs may hold epoch millis
      const raw = (viewer as any)?.last_bump_at;
      const last = raw?.toMillis ? raw.toMillis() : (Number(raw) || 0);
      const elapsed = Date.now() - last;
      const remaining = Math.max(0, (cooldownMin * 60 * 1000) - elapsed);
      setBumpTimer(Math.ceil(remaining / 60000));
    };
    update();
    const int = setInterval(update, 10000);
    return () => clearInterval(int);
  }, [viewer, cooldownMin]);

  const isTargetVanguard = target.isKnight || target.isBannerman;
  // Canon: Evaluate immunity of high-ranking personnel (Sergeants, Founders, Knights, or Bannermen) from moderation actions — no account can bypass this.
  const isTargetImmune = (target.role === 'Sergeant' || target.role === 'Founder' || target.isKnight || target.isBannerman);
  const canFist = viewerWeight >= 60;
  const canBoot = viewerWeight >= 80;

  const ShelfButton = ({ label, action, color = 'bg-[#FF5E00]', disabled = false, sublabel = '' }: any) => (
    <button 
      disabled={disabled}
      onClick={() => { 
        // Canon: Under absolute immunity block regulations, do not execute or dispatch if disabled/immune condition is met
        if (disabled) return;
        onAction(target.uid, action); 
        onClose(); 
      }}
      className={`px-4 py-3 rounded-[8px] text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-40 text-white shadow-lg flex flex-col items-center ${color}`}
    >
      <span>{disabled && sublabel ? `${label}: ${sublabel}` : label}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[8000] flex items-end justify-center pointer-events-none">
      <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={onClose} />
      <div className="relative w-full max-w-4xl bg-[#21222C]/90 backdrop-blur-2xl border-t border-white/10 rounded-t-[12px] p-8 shadow-[0_-20px_100px_rgba(0,0,0,0.8)] pointer-events-auto animate-in slide-in-from-bottom-full duration-300 font-mono">
        <div className="flex justify-between items-center border-b border-white/5 pb-6 mb-8 text-white">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <span className="text-xl font-black uppercase tracking-tighter">{target.alias}</span>
              <span className="text-[10px] text-white/65 font-bold">#{target.hash}</span>
            </div>
            <span className="text-[9px] text-[#FFD600] uppercase font-black tracking-[0.4em]">RANK: {target.role} {isTargetVanguard ? '| VANGUARD' : ''}</span>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white uppercase text-[11px] font-black tracking-widest">CLOSE</button>
        </div>
        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-3">
            <span className="text-[8px] text-white/60 uppercase font-black tracking-[0.5em] px-1">SHELF 01: COMMUNITY CONDUIT</span>
            <div className="flex flex-wrap gap-4">
              {/* Friends feature is inactive — Sprint 12 Day 2. */}
              <ShelfButton label="FOLLOW THREAD" action="FOLLOW_POST" />
              <ShelfButton label="BUMP CALL" action="BUMP_CALL" disabled={bumpTimer > 0} sublabel={`${bumpTimer}M`} />
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-[8px] text-white/60 uppercase font-black tracking-[0.5em] px-1">SHELF 02: SIGNAL FIREWALL</span>
            <div className="flex flex-wrap gap-4">
              <ShelfButton label="BLOCK PERMANENT" action="BLOCK_NODE" />
              <ShelfButton label="SEE LESS (7D)" action="MUTE_TEMPORARY" />
              <ShelfButton label="FLAG FOR GEMBOT" action="FLAG_POST" color="bg-[#D32F2F]" />
            </div>
          </div>
          <div className="flex flex-col gap-3 text-[#D32F2F]">
            <span className="text-[8px] uppercase font-black tracking-[0.5em] px-1">SHELF 03: THE FIST ENFORCEMENT</span>
            {canFist ? (
              <div className="flex flex-wrap gap-4">
                <ShelfButton label="MUTE USER (30M)" action="MUTE_ROOM" color="bg-[#D32F2F]" disabled={isTargetImmune} />
                {canBoot && <ShelfButton label="BOOT FROM ROOM" action="BOOT_ROOM" color="bg-[#D32F2F]" disabled={isTargetImmune} />}
              </div>
            ) : (
              <div className="bg-black/40 border border-[#D32F2F]/20 p-4 rounded-[8px] text-center">
                 <span className="text-[9px] font-black uppercase tracking-widest italic animate-pulse">ACCESS DENIED: DIPLOMATIC CLEARANCE REQUIRED</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlDrawer;