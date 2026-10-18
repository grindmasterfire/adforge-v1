import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ViewState, BrainContextType } from '../types';
import { useLedger } from './slices/ledgerSlice';
import { useSocial } from './slices/socialSlice';
import { useIdentity } from './slices/identitySlice';
import { getStreakDelta, getRefDelta, getCrewDelta, calculateSummitMultiplier, liveStreak } from './physics';

/**
 * ADFORGE_BRAIN_SWITCHBOARD_V1.3
 * The central coordination hub for all sovereign logical nodes.
 * Protocol: High-density routing and state distribution.
 */
const BrainContext = createContext<BrainContextType | undefined>(undefined);

export const BrainProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [view, setView] = useState<ViewState>(ViewState.SPLASH);
  const [crewPower, setCrewPower] = useState(0);
  const [summitEngine, setSummitEngine] = useState({ ds: 0, dr: 0, dc: 0, multiplier: 1.0 });
  
  // 1. DOCK SOVEREIGN SLICES
  const identity = useIdentity(crewPower, setView, view);
  const userNode = identity.acolyte ? { uid: identity.acolyte.uid } : null;
  const social = useSocial(userNode, identity.acolyte);
  const ledger = useLedger(userNode, identity.acolyte);

  // 2. REACTIVE PHYSICS SYNC: Feed Unit power back to Identity for multiplier logic
  useEffect(() => {
    const log = (social.crew as any)?.power_log || [];
    const limit = Date.now() - 2592000000; // 30 days in ms
    const power_last_30d = log
      .filter((entry: { power: number; ts: number }) => entry.ts >= limit)
      .reduce((sum: number, entry: { power: number }) => sum + entry.power, 0);

    const effectivePower = log.length > 0 ? Math.max(0, power_last_30d) : (social.crew?.total_power || 0);

    if (effectivePower !== crewPower) setCrewPower(effectivePower);
  }, [social.crew?.total_power, (social.crew as any)?.power_log, crewPower]);

  // 3. SUMMIT ENGINE: Calculate canonical multiplier from live inputs
  useEffect(() => {
    if (!identity.acolyte) {
      setSummitEngine({ ds: 0, dr: 0, dc: 0, multiplier: 1.0 });
      return;
    }
    const streak = liveStreak(identity.acolyte.streak, identity.acolyte.last_ritual);
    const inCrew = !!identity.acolyte.crew_id;
    const ds = getStreakDelta(streak);
    const dr = getRefDelta(identity.acolyte.referral_points);
    const dc = getCrewDelta(crewPower, inCrew);
    const multiplier = calculateSummitMultiplier(streak, identity.acolyte.referral_points, crewPower, inCrew);
    setSummitEngine({ ds, dr, dc, multiplier });
  }, [identity.acolyte, crewPower]);

  // 4. TRIGGER SYSTEM SETTLEMENTS (ARREARS ENGINE)
  useEffect(() => {
    if (view === ViewState.MAINNAV && identity.acolyte) {
      ledger.settleArrears();
    }
  }, [view, identity.acolyte]);

  // 5. CONSOLIDATED CONTEXT VALUE
  const brainValue: BrainContextType = {
    view, setView, acolyte: identity.acolyte, crew: social.crew, transactions: ledger.transactions, loading: identity.loading, summitEngine,
    inboxItems: ledger.inboxItems,
    markInboxRead: ledger.markInboxRead,
    executeMilestoneHandshake: ledger.executeMilestoneHandshake,
    settleArrears: ledger.settleArrears,
    generateForensicProof: ledger.generateForensicProof,
    updateAlias: identity.updateAlias,
    maintainStreak: identity.maintainStreak,
    forceIdentitySolder: () => identity.forceIdentitySolder(identity.acolyte?.uid || ''),
    logout: identity.logout,
    recordChaosPost: identity.recordChaosPost,
    clearCelebration: identity.clearCelebration,
    initiateTransfer: social.initiateTransfer,
    acceptTransfer: social.acceptTransfer,
    sealDeed: social.sealDeed,
    cancelHandshake: social.cancelHandshake,
    forgeNewCrew: social.forgeNewCrew,
    forgeNewClan: social.forgeNewClan,
    applyToClan: social.applyToClan,
    voteOnClanApplication: social.voteOnClanApplication,
    postSignal: social.postSignal,
    matrixAction: social.matrixAction,
    voteDissolution: social.voteDissolution,
    applyToCrew: social.applyToCrew,
    acceptApplication: social.acceptApplication,
    declineApplication: social.declineApplication,
    leaveCrew: social.leaveCrew
  };

  return <BrainContext.Provider value={brainValue}>{children}</BrainContext.Provider>;
};

export const useBrain = () => {
  const context = useContext(BrainContext);
  if (context === undefined) throw new Error('useBrain must be used within a BrainProvider');
  return context;
};