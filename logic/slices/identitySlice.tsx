import { useState, useEffect, useCallback, useRef } from 'react';
import { onAuthStateChanged, signOut } from '@firebase/auth';
import { doc, onSnapshot, serverTimestamp, updateDoc, setDoc } from '@firebase/firestore';
import { auth, db, OperationType, handleFirestoreError, callFunction } from '../firebase';
import { AcolyteData, ViewState } from '../../types';
import { updateAliasAction, mapUserDocToAcolyte } from './identityUtils';

/**
 * IDENTITY_SOLDER_SLICE_V1.3
 * Sovereign authentication and profile management node.
 * Protocol: High-density identity lifecycle.
 */
export const useIdentity = (crewPower: number, setView: (v: ViewState) => void, currentView: ViewState) => {
  const [acolyte, setAcolyte] = useState<AcolyteData | null>(null);
  const [loading, setLoading] = useState(true);

  const currentViewRef = useRef<ViewState>(currentView);
  useEffect(() => {
    currentViewRef.current = currentView;
  }, [currentView]);

  const currentUser = auth.currentUser;

  // Capture ?ref= once on initial page load, before login fires. loginWithGoogle uses
  // signInWithPopup (not a redirect), so the main page's URL never actually changes
  // during auth — but localStorage is still the more robust store here since it
  // survives a page reload between landing and the account-creation write below.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) {
      localStorage.setItem('pending_referral_code', ref);
    }
  }, []);

  const forceIdentitySolder = useCallback(async (uid: string) => {
    const defaultAlias = `Acolyte_${uid.slice(0, 5)}`;
    try {
      await setDoc(doc(db, "users", uid), {
        alias: defaultAlias,
        alias_lower: defaultAlias.toLowerCase(),
        role: 'Acolyte',
        power: 0, 
        wallet_balance: 0, 
        escrow_balance: 0, 
        streak: 0, 
        referral_count: 0, 
        referral_points: 0, 
        crews_forged_total: 0, 
        created_at: serverTimestamp(), 
        last_ritual: null, 
        last_chaos_post: null, 
        hasWinningCelebration: false, 
        sum_stakes: 0, 
        production_24h: 0,
        referral_code: uid.substring(0, 8).toUpperCase(),
        referred_by: '',
        isBannerman: false,
        isKnight: false,
        bounty_claimed: false,
        breadloop_today: 0,
        last_breadloop_at: null,
        // Default World Wall gatekeeper acceptance state to false on initial user creation
        world_wall_signed: false,
        isTop500: false,
        // Canon (Bug #51): is_council defaults false on creation.
        // Set true server-side only when Founder accepts Council seat.
        is_council: false,
        pii_violations: 0,
        social_engineering_violations: 0,
        room_mute_expiry: null,
        room_boot_expiry: null,
        gem_contact_type: null
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
      return;
    }

    // Register the referral, if a code was captured on landing. Never blocks account
    // creation — an invalid code, self-referral, or any other rejection is swallowed.
    const pendingCode = localStorage.getItem('pending_referral_code');
    if (pendingCode) {
      try {
        await callFunction('registerReferral', { referrerCode: pendingCode });
      } catch (error) {
        console.error('[REFERRAL] registerReferral failed (non-blocking):', error);
      }
      localStorage.removeItem('pending_referral_code');
    }
  }, []);

  // Deliberately no try/catch here (unlike this file's other update* methods) —
  // updateAliasAction's rejection (already-taken, cooldown) must reach the
  // caller so WalletAndProfile.tsx can show it, not just log it.
  const updateAlias = useCallback(async (newAlias: string) => {
    if (currentUser) {
      await updateAliasAction(newAlias);
    }
  }, [currentUser]);

  // Streak is server-owned (it feeds the settlement multiplier). recordRitual
  // counts at most once per UTC day, so calling it on every app open is safe.
  const maintainStreak = useCallback(async () => {
    if (!currentUser) return;
    try {
      await callFunction('recordRitual', {});
    } catch {
      // Non-critical — the next app open retries the daily check-in
    }
  }, [currentUser]);
  const ritualSentRef = useRef<string | null>(null);

  const recordChaosPost = useCallback(async () => {
    if (currentUser) {
      try {
        await updateDoc(doc(db, "users", currentUser.uid), { last_chaos_post: serverTimestamp() });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
      }
    }
  }, [currentUser]);

  const clearCelebration = useCallback(async () => {
    if (currentUser) {
      try {
        await updateDoc(doc(db, "users", currentUser.uid), { hasWinningCelebration: false });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
      }
    }
  }, [currentUser]);

  const logout = async () => {
    try {
      await signOut(auth);
      sessionStorage.clear();
      setView(ViewState.SPLASH);
    } catch (err) { console.error("DISCONNECT_FAILURE:", err); }
  };

  // Fix: previously only the onAuthStateChanged cleanup was returned — the
  // Firestore onSnapshot on users/{uid} was never unsubscribed on effect
  // re-run. Since crewPower is a dependency (needed fresh inside handleSession
  // for the multiplier calc) and changes routinely as crew data streams in,
  // this leaked a new duplicate listener on the same doc every time it did.
  // Now both listeners are combined into one returned cleanup.
  useEffect(() => {
    let unsub = () => {};
    const handleSession = (user: { uid: string } | null) => {
      if (user) {
        unsub = onSnapshot(doc(db, "users", user.uid), async (snap) => {
          if (!snap.exists()) await forceIdentitySolder(user.uid);
          else {
            // Crew delta requires server-side power_log read (settleArrears.ts).
            // Client display uses 0 for undocked users; docked users show base 0.05 floor only.
            const effectiveCrewPower = snap.data().crew_id ? crewPower : 0;
            setAcolyte(mapUserDocToAcolyte(user.uid, snap.data(), effectiveCrewPower));
            setLoading(false);
            // Daily check-in once per signed-in session
            if (ritualSentRef.current !== user.uid) {
              ritualSentRef.current = user.uid;
              callFunction('recordRitual', {}).catch(() => { /* retried next open */ });
            }
            if (currentViewRef.current === ViewState.SPLASH || currentViewRef.current === ViewState.LOGIN) setView(ViewState.MAINNAV);
          }
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        });
      } else {
        setAcolyte(null); setLoading(false); unsub();
        if (currentViewRef.current !== ViewState.SPLASH && currentViewRef.current !== ViewState.LOGIN) setView(ViewState.LOGIN);
      }
    };

    // Real Firebase Auth sessions only — no mock/dev session path
    const authUnsub = onAuthStateChanged(auth, handleSession);

    return () => {
      authUnsub();
      unsub();
    };
  }, [crewPower]);

  return { acolyte, loading, logout, updateAlias, maintainStreak, recordChaosPost, clearCelebration, forceIdentitySolder };
};