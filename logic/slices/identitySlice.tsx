import { useState, useEffect, useCallback, useRef } from 'react';
import { onAuthStateChanged, signOut, getRedirectResult } from '@firebase/auth';
import { getAuth } from 'firebase/auth';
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
  const [devUser, setDevUser] = useState<{ uid: string } | null>(null);

  const currentViewRef = useRef<ViewState>(currentView);
  useEffect(() => {
    currentViewRef.current = currentView;
  }, [currentView]);

  const currentUser = auth.currentUser || devUser;

  // Capture ?ref= once on initial page load, before login fires. loginWithGoogle uses
  // signInWithRedirect, which navigates away and back — localStorage is required here
  // (not sessionStorage) since it survives that full page reload between landing and
  // the account-creation write below.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) {
      localStorage.setItem('pending_referral_code', ref);
    }
  }, []);

  // Completes the signInWithRedirect flow from loginWithGoogle (logic/firebase.ts) after
  // Google redirects back and the page reloads. onAuthStateChanged below still picks up
  // the resulting signed-in user, but a failed redirect (e.g. account-exists-with-different-
  // credential) only surfaces its error through this call.
  useEffect(() => {
    getRedirectResult(auth).catch((err) => console.error('[AUTH] getRedirectResult failed:', err));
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

  const maintainStreak = useCallback(async () => {
    if (!currentUser || !acolyte) return;
    const now = Date.now(), lastRitualMs = acolyte.last_ritual?.toMillis() || 0, diff = now - lastRitualMs;
    const newStreak = diff > 172800000 ? 1 : (acolyte.streak || 0) + 1;
    try {
      await updateDoc(doc(db, "users", currentUser.uid), { streak: newStreak, last_ritual: serverTimestamp() });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  }, [currentUser, acolyte]);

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

  /**
   * loginAsArchitect
   * Purpose: Forces local state bypass to log in as the System Architect with full credentials, bypassing database checks.
   * Cleaves the temporary in-memory clan_id designation to secure real isolation profiles.
   */
  const loginAsArchitect = () => {
    // Disable active loading transitions and spinners instantly
    setLoading(false);

    // uses real Firebase Auth UID so Firestore security rules pass — rules check request.auth.uid, not the mock identity uid.
    const auth = getAuth();
    const uid = auth.currentUser?.uid || 'MOCK_MEMBER_1';

    // Securely solder Architect profile properties directly in reactive context
    setAcolyte({
      // Unique user identifier corresponding to the secure hardware/token override
      uid: uid, 
      // User alias for display across system layers
      alias: 'ARCHITECT_NODE', 
      // Security role classification (system operator baseline)
      role: 'Founder Prime', 
      // Abstract ledger power measurement score rating
      power: 100000, 
      // Live standard wallet balance
      wallet_balance: 100000, 
      // Non-spendable settlement escrow balance
      escrow_balance: 0, 
      // Real daily consecutive attendance streak
      streak: 99, 
      // Apex Sky-Limit multiplier score
      multiplier: 1.2625, 
      // Date tracking corresponding to last physical ritual activity
      last_ritual: null, 
      // Resident Crew identifier reference
      crew_id: null, 
      // dev solder value — real clan_id is overwritten by onSnapshot listener; this just ensures the room renders immediately without a null flash.
      clan_id: 'TEST_CLAN_ALPHA', 
      // Total number of direct Tier 1 referrals registered
      referral_count: 0, 
      // Cumulative score point metrics derived from the referral tree
      referral_points: 0, 
      // Lifelong total count of Crews successfully forged
      crews_forged_total: 0, 
      // System administrator flag
      isArchitect: true, 
      // Total amount staked across active sweepstakes
      sum_stakes: 50000, 
      // Combined coin production over the preceding 24 hours
      production_24h: 12000
    });
    // Set immediate visual state targeting Main Dashboard navigation
    setView(ViewState.MAINNAV);
  };

  const logout = async () => {
    try {
      await signOut(auth);
      sessionStorage.clear();
      setDevUser(null);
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
            setAcolyte(mapUserDocToAcolyte(user.uid, snap.data(), crewPower));
            setLoading(false);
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

    const authUnsub = devUser ? null : onAuthStateChanged(auth, handleSession);
    if (devUser) handleSession(devUser);

    return () => {
      authUnsub?.();
      unsub();
    };
  }, [devUser, crewPower]);

  return { acolyte, loading, loginAsArchitect, logout, updateAlias, maintainStreak, recordChaosPost, clearCelebration, forceIdentitySolder };
};