import React, { useEffect, useState } from 'react';
import { useBrain } from '../../logic/brainfile';
import { callFunction } from '../../logic/firebase';
import { ClanRaffleCard } from '../Clans/ClanRaffleCard';
import { SeederForge } from '../Raffles/SeederForge';
import { isRoyaltyProfile } from '../Raffles/isRoyaltyProfile';
import { useCrewRaffles } from './useCrewRaffles';

/**
 * CrewRaffles
 * The crew's private 31-day monthly drum. Royalty can seed one; every crew
 * member can buy tickets. Seeding, buying and the draw all run server-side
 * (seedCrewRaffle, joinRaffle, closeRaffle).
 */
const CrewRaffles: React.FC = () => {
  const { acolyte } = useBrain();
  const raffles = useCrewRaffles(acolyte?.crew_id);
  const [showSeeder, setShowSeeder] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const canSeed = isRoyaltyProfile(acolyte);

  // 1Hz tick drives the card countdowns
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSeed = async (name: string, price: number, _type: unknown, stake: number) => {
    setSeedError(null);
    try {
      await callFunction('seedCrewRaffle', { name, price, stake });
      setShowSeeder(false);
    } catch (e: any) {
      setShowSeeder(false);
      setSeedError(e?.message || 'Could not seed the drum.');
    }
  };

  const handleJoin = async (id: string, qty: number) => {
    await callFunction('joinRaffle', { raffleId: id, quantity: qty });
  };

  return (
    <div className="flex flex-col gap-4 w-full pb-32 font-mono" id="crew-raffles">
      {canSeed && (
        <button
          onClick={() => setShowSeeder(true)}
          className="w-full bg-[#FFD600] text-black px-4 py-2.5 rounded-[8px] text-[10px] font-black uppercase tracking-widest border-b-4 border-[#B8860B] active:scale-95"
        >
          Seed the Monthly Drum
        </button>
      )}
      {seedError && (
        <div className="text-[10px] font-black uppercase tracking-widest text-[#D32F2F] px-1">{seedError}</div>
      )}

      {raffles.map(r => (
        // Crew drums carry no royalty gate on the card: every member may join
        <ClanRaffleCard key={r.id} raffle={r} viewerWeight={100} currentTime={currentTime} onJoin={handleJoin} />
      ))}
      {raffles.length === 0 && (
        <div className="py-16 text-center text-white/60 text-[10px] font-black uppercase tracking-widest">
          No monthly drum running
        </div>
      )}

      <div className="bg-[#21222C] border border-white/10 p-5 rounded-[12px] flex flex-col gap-1.5 font-sans">
        <h5 className="text-[10px] font-black text-[#FFD600] uppercase tracking-widest">Crew Monthly Drum</h5>
        <p className="text-[10px] text-[#FAFAFA] leading-relaxed">
          Private to this crew — no one outside it can see or join. Crew royalty (Bannerman, Knight, Mod, Admin, Founder) seeds it with 1–1,000 coins and sets a ticket price of 1–1,000 coins. It runs 31 days, then draws: 75% to the winner, the rest to the vault and platform.
        </p>
      </div>

      {showSeeder && (
        <SeederForge onClose={() => setShowSeeder(false)} onExecute={handleSeed} forcedType="PRIVATE_MONTHLY" allowedTypes={['PRIVATE_MONTHLY']} />
      )}
    </div>
  );
};

export default CrewRaffles;
