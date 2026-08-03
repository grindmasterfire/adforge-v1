import { setGlobalOptions } from 'firebase-functions/v2';
setGlobalOptions({ cpu: 'gcf_gen1' });
// Fix (Sprint 20): This codebase mixes v1 and v2 Cloud Functions.
// Without this, firebase-tools applies a v2 CPU default across the
// entire deploy, which the 17 v1-declared functions in this file
// cannot accept (they are GCF Gen 1 and have no CPU dial). This
// line restores Gen 1-native CPU behavior so v1 and v2 functions
// can coexist in one deploy.

export * from './social';
export * from './breadloop';
export * from './raffle';
export * from './raffleSeed';
export * from './clanRaffle';
export * from './raffleClose';
export * from './referral';
export * from './payout';
export * from './offerwallCallback';
export * from './vanguard'; // dailyVanguardCalculation
export * from './clanYield'; // dailyClanYieldCalculation
export * from './bclassDiscovery'; // gembotBClassDiscovery
export * from './littleGem'; // littleGemHotline
export * from './gembot'; // gembotWorldWall
export * from './offerwallMilestone';
export * from './clanGovernance'; // clanBestowRank, clanBootMember, clanMuteMember
export * from './clanAlliance';   // clanExecuteSeal, clanInitiateDissolution
export * from './forgeNewCrew';   // forgeNewCrew

