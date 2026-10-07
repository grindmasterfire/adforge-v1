import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, limit, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../../logic/firebase';
import { AcolyteData } from '../../types';

/**
 * useBreadloopLobbyStats
 * Custom hook to manage lobby missed sessions and dynamic cooldown timers.
 * Part of the Atomic Design cleanup to meet 250-line CAP guidelines.
 */
export const useBreadloopLobbyStats = (acolyte: AcolyteData) => {
  const [missedCount, setMissedCount] = useState(0);
  const [missedCoins, setMissedCoins] = useState(0);
  const [cooldownTimeLeft, setCooldownTimeLeft] = useState<string | null>(null);

  // 1. Calculate missed windows inside 24h
  useEffect(() => {
    let active = true;
    const fetchMissed = async () => {
      try {
        const lastAt = acolyte.last_breadloop_at;
        const cutoffTimestamp = lastAt
          ? (lastAt.toDate ? lastAt : Timestamp.fromDate(new Date(lastAt)))
          : Timestamp.fromMillis(Date.now() - 24 * 60 * 60 * 1000);

        const qSelect = query(
          collection(db, 'breadloop_windows'),
          where('window_end', '>', cutoffTimestamp),
          orderBy('window_end', 'desc'),
          limit(50)
        );

        const snap = await getDocs(qSelect);
        if (!active) return;

        let count = 0;
        let coins = 0;
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d.status === 'CLOSED') {
            count++;
            coins += d.prize_coins || 0;
          }
        });
        setMissedCount(count);
        setMissedCoins(coins);
      } catch {
        // Missed session calc failed — counts default to 0; lobby still functional
      }
    };
    fetchMissed();
    return () => { active = false; };
  }, [acolyte.last_breadloop_at]);

  // 2. Cooldown counting logic (4 hours limit)
  useEffect(() => {
    const lastAt = acolyte.last_breadloop_at;
    if (!lastAt) {
      setCooldownTimeLeft(null);
      return;
    }

    const lastMs = lastAt.seconds ? lastAt.seconds * 1000 : new Date(lastAt).getTime();
    const COOLDOWN_MS = 4 * 60 * 60 * 1000;
    const targetMs = lastMs + COOLDOWN_MS;

    const updateCooldown = () => {
      const remaining = targetMs - Date.now();
      if (remaining <= 0) {
        setCooldownTimeLeft(null);
        return;
      }
      const hrs = Math.floor(remaining / 3600000);
      const mins = Math.floor((remaining % 3600000) / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      setCooldownTimeLeft(
        `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      );
    };

    updateCooldown();
    const interval = setInterval(updateCooldown, 1000);
    return () => clearInterval(interval);
  }, [acolyte.last_breadloop_at]);

  return { missedCount, missedCoins, cooldownTimeLeft };
};
