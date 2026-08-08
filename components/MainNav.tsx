import React, { useState, useEffect } from 'react';
import { useBrain } from '../logic/brainfile';
import { ViewState } from '../types';
import { NAV_ICONS } from './MainNav/atoms/NavIcons';
import NavCard from './MainNav/molecules/NavCard';
import { BreadloopMissedModal } from './shared/BreadloopMissedModal';
import { db } from '../logic/firebase';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';

/**
 * MAIN_NAV_SWITCHBOARD
 * Role: Clinical Grid Coordinator with Missed Session Monitoring and FOMO injection.
 * Architecture: 2x4 Grid Map.
 * Canon Reference: Breadloop V2 — Missed Session Activities & Summary Modal.
 */
const MainNav: React.FC = () => {
  const { setView, acolyte } = useBrain();

  // State to track if missed session pop-up needs to fire
  const [showMissedModal, setShowMissedModal] = useState(false);
  const [missedCount, setMissedCount] = useState(0);
  const [missedCoins, setMissedCoins] = useState(0);

  /**
   * Missed Breadloop query
   * Purpose: On MainNav mount, checks how many breadloop windows closed since the user's last session.
   * Only fires if user has used Breadloop before (has a prior last_breadloop_at).
   * Canon Reference: Breadloop V2 — missed sessions FOMO pop-up on app open.
   */
  useEffect(() => {
    // If the acolyte profile is not yet loaded, if they have never done a breadloop, or if
    // the modal has already fired this browser session (sessionStorage — survives MainNav
    // remounts on dashboard navigation, unlike component state, and clears on tab close).
    if (!acolyte?.last_breadloop_at || sessionStorage.getItem('breadloop_fomo_shown')) return;

    // Direct fetch sequence to compute closed window states in the background since user's last presence
    const fetchMissed = async () => {
      try {
        const lastMs = acolyte.last_breadloop_at.toMillis
          ? acolyte.last_breadloop_at.toMillis()
          : new Date(acolyte.last_breadloop_at).getTime();

        const lastTimestamp = Timestamp.fromMillis(lastMs);

        // Fetch all closed windows with window_end past user's last activity
        const q = query(
          collection(db, 'breadloop_windows'),
          where('status', '==', 'CLOSED'),
          where('window_end', '>', lastTimestamp)
        );

        const snap = await getDocs(q);
        if (snap.empty) return;

        const count = snap.size;
        const coins = snap.docs.reduce(
          (sum, d) => sum + (d.data().prize_coins || 0),
          0
        );

        // Windows can close with zero payout (empty window, no eligible seats) — don't
        // FOMO the user with a "0 COINS" popup when nobody actually won anything.
        if (coins === 0) return;

        // At least one window paid out since they logged off — trigger the user-facing modal
        setMissedCount(count);
        setMissedCoins(coins);
        setShowMissedModal(true);
        sessionStorage.setItem('breadloop_fomo_shown', '1');
      } catch (err) {
        // Non-critical — swallow silently, modal just won't show if ledger queries fail
        console.error('MISSED_BREADLOOP_QUERY_ERROR:', err);
      }
    };

    fetchMissed();
  }, [acolyte?.last_breadloop_at]);

  /**
   * handleGoToBreadloop
   * Purpose: Navigates user to Breadloop room from modal.
   * Canon Reference: Missed sessions FOMO CTA.
   */
  const handleGoToBreadloop = () => {
    setView(ViewState.BREADLOOP);
  };

  const rooms = [
    { view: ViewState.OFFERWALL, label: 'Offerwall', sigil: 'OFFERWALL' },
    { view: ViewState.WORLDWALL, label: 'Worldwall', sigil: 'WORLDWALL' },
    { view: ViewState.BREADLOOP, label: 'Breadloop', sigil: 'BREADLOOP' },
    { view: ViewState.RAFFLES, label: 'Raffles', sigil: 'RAFFLES' },
    { view: ViewState.CREWS, label: 'Crews', sigil: 'CREWS' },
    { view: ViewState.CLANS, label: 'Clans', sigil: 'CLANS' },
    { view: ViewState.REFERRALS, label: 'Referrals', sigil: 'REFERRALS' },
    { view: ViewState.WALLETANDPROFILE, label: 'Profile', sigil: 'WALLETANDPROFILE' },
  ];

  return (
    <>
      {showMissedModal && (
        <BreadloopMissedModal
          missedCount={missedCount}
          missedCoins={missedCoins}
          onDismiss={() => setShowMissedModal(false)}
          onGoToBreadloop={handleGoToBreadloop}
        />
      )}
      <div className="grid grid-cols-2 grid-rows-4 gap-6 p-6 h-full w-full overflow-hidden" id="mainnav-grid-holder">
        {rooms.map((room) => {
          const Icon = NAV_ICONS[room.sigil as keyof typeof NAV_ICONS];
          return (
            <NavCard 
              key={room.view}
              label={room.label}
              icon={<Icon className="w-12 h-12" />}
              onClick={() => setView(room.view)}
            />
          );
        })}
      </div>
    </>
  );
};

export default MainNav;