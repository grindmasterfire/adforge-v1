import React, { useEffect, useState } from 'react';

const GRACE_MS = 168 * 60 * 60 * 1000; // mirrors functions/src/clanSever.ts

/**
 * IntegrityCountdown
 * Charter Panel 5: once a clan that reached 4 crews drops below the floor,
 * a one-week clock runs until Gembot severs it. Shows nothing when no clock runs.
 */
export const IntegrityCountdown: React.FC<{ warningAt: number | null }> = ({ warningAt }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!warningAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [warningAt]);
  if (!warningAt) return null;

  const left = Math.max(0, warningAt + GRACE_MS - now);
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return (
    <div className="w-full border-2 border-[#D32F2F] rounded-[12px] p-4 flex flex-col items-center gap-1 animate-pulse font-mono">
      <span className="text-[9px] font-black uppercase tracking-widest text-[#D32F2F]">Alliance integrity compromised</span>
      <span className="text-2xl font-black text-white">{String(h).padStart(3, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</span>
      <span className="text-[9px] text-white/75 uppercase tracking-widest text-center">Dock a 4th crew before this hits zero, or the clan is severed</span>
    </div>
  );
};
