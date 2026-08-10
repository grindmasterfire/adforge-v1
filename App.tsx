import React from 'react';
import { useBrain } from './logic/brainfile';
import { ViewState } from './types';
import Splash from './components/Splash';
import Login from './components/Login/Login';
import MainNav from './components/MainNav';
import RoomShell from './components/RoomShell';
import Raffles from './components/Raffles';
import Breadloop from './components/Breadloop';
import WalletAndProfile from './components/WalletAndProfile';
import Offerwall from './components/Offerwall/Offerwall';
import Referrals from './components/Referrals/Referrals';
import Crews from './components/Crews/Crews';
import Clans from './components/Clans';
import Worldwall from './components/Worldwall';
import Atmosphere from './components/shared/Atmosphere';

const App: React.FC = () => {
  const { view, loading } = useBrain();

  if (view === ViewState.SPLASH) return <Splash />;
  if (view === ViewState.LOGIN) return <Login />;

  // Explicit Authentication & Profile Sync Gateway
  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-transparent select-none relative overflow-hidden font-mono text-[#FAFAFA]" id="docking-profile-sync">
        {/* DEEP EMBER BACKGROUND GLOW */}
        <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-t from-[#800000]/15 to-transparent z-0" />
        
        {/* INDUSTRIAL COMPLIANCE AND SECURITY HUD FRAME */}
        <div className="absolute top-6 left-6 text-white/20 text-[10px] tracking-widest" id="sync-hud-sec">[ AUDIT: LIVE_SYNC ]</div>
        <div className="absolute top-6 right-6 text-white/20 text-[10px] tracking-widest" id="sync-hud-database">[ NET: ENTERPRISE_LEDGER ]</div>
        <div className="absolute bottom-6 left-6 text-[#FF6D00]/40 text-[10px] tracking-widest" id="sync-hud-status">[ STATUS: DOCKING_GATEWAYS_SECURE ]</div>
        <div className="absolute bottom-6 right-6 text-[#FFD600]/40 text-[10px] tracking-widest" id="sync-hud-platform">[ SYSTEM: COOP_V1.3 ]</div>

        <div className="relative z-10 flex flex-col items-center gap-8 max-w-sm px-6 text-center">
          {/* THE GOLD-EMBER COG SPINNER */}
          <div className="relative w-24 h-24 flex items-center justify-center" id="sync-spinner-wrapper">
            {/* Glowing Aura */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#D32F2F] via-[#FF6D00] to-[#FFD600] rounded-full blur-2xl opacity-20 animate-pulse" />
            
            {/* Double Segment Outer Dashed Cog */}
            <div className="absolute inset-0 border-2 border-dashed border-[#FF6D00] rounded-full animate-spin [animation-duration:6s]" />
            {/* Dotted Inner Reverse Cog */}
            <div className="absolute inset-3 border border-dotted border-[#FFD600]/40 rounded-full animate-spin [animation-duration:10s] [animation-direction:reverse]" />
            
            {/* Central Scribe Flame Emblem */}
            <div className="text-4xl select-none animate-bounce" id="sync-flame-icon">🔥</div>
          </div>

          <div className="space-y-3" id="sync-text-block">
            <h1 className="text-[#FFD600] text-sm font-black tracking-[0.3em] uppercase">DOCKING PROFILE SYNC</h1>
            <p className="text-white/60 text-[11px] tracking-wider leading-relaxed">
              SYNCHRONIZING ACOLYTE ASSETS AND RITUAL STREAKS FROM THE CO-OP VAULT...
            </p>
          </div>

          {/* PULSING COMPLIANCE BAR */}
          <div className="w-48 h-[2px] bg-white/5 relative overflow-hidden rounded" id="sync-progress-container">
            <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-[#FF6D00] to-[#FFD600] w-1/3 animate-ping-progress rounded" id="sync-progress-bar" />
          </div>
        </div>

        <style>{`
          @keyframes xpPingProgress {
            0% { left: -33%; width: 33%; }
            50% { width: 50%; }
            100% { left: 100%; width: 33%; }
          }
          .animate-ping-progress {
            animation: xpPingProgress 1.8s infinite ease-in-out;
          }
        `}</style>
      </div>
    );
  }

  const isDashboard = view === ViewState.MAINNAV;
  const winMarquee = "[ RECENT BREADLOOP WINS: ALIAS_01 +500 COINS ] [ ALIAS_42 +1200 COINS ] [ ALIAS_PROTOTYPE +2500 COINS ] ";
  // Copy pass: internal "GEMBOT INTEL"/"NODE" identifiers replaced with user-facing marquee text
  const intelMarquee = "[ PLATFORM ONLINE ] [ RAFFLES ACTIVE ] [ OFFERWALL SYNC ] ";
  const offerwallMarquee = "[ OFFERWALL COMPLETION: CREW_EPSILON +250,000 COINS ] [ CLAN_VOID +100,000 COINS ] [ UNIT_ALPHA +450,000 COINS ] ";

  return (
    <div className="h-screen overflow-hidden flex flex-col font-sans relative">
      {/* SOVEREIGN ATMOSPHERE FOUNDATION */}
      <Atmosphere />

      {/* TACTICAL TICKER STACK - DASHBOARD ONLY */}
      {isDashboard && (
        <div className="shrink-0 z-10 border-b border-white/5 bg-black/10 pt-4 pb-2">
          <div className="marquee-row text-white font-mono">
            <div className="animate-marquee" style={{ animationDuration: '15s' }}>{winMarquee}</div>
          </div>
          <div className="marquee-row text-[#FFFF00] font-mono">
            <div className="animate-marquee" style={{ animationDuration: '25s' }}>{intelMarquee}</div>
          </div>
          <div className="marquee-row text-[#FF5E00] font-mono">
            <div className="animate-marquee" style={{ animationDuration: '40s' }}>{offerwallMarquee}</div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden relative z-10">
        {isDashboard ? <MainNav /> : (
          <div className="h-full w-full">
            {view === ViewState.WALLETANDPROFILE && <WalletAndProfile />}
            {view === ViewState.OFFERWALL && <Offerwall />}
            {view === ViewState.REFERRALS && <Referrals />}
            {view === ViewState.RAFFLES && <Raffles />}
            {view === ViewState.BREADLOOP && <Breadloop />}
            {view === ViewState.CREWS && <Crews />}
            {view === ViewState.CLANS && <Clans />}
            {view === ViewState.WORLDWALL && <Worldwall />}
            {view === ViewState.INVENTORY && <RoomShell title="INVENTORY" />}
          </div>
        )}
      </div>

      {/* BILLBOARD VOID - DASHBOARD ONLY */}
      {isDashboard && (
        <div className="h-[90px] border-t border-white/5 bg-black/40 shrink-0 flex items-center justify-center z-50">
          <span className="opacity-20 text-[10px] tracking-[2.5em] font-black text-white uppercase">AD_SLOT</span>
        </div>
      )}
    </div>
  );
};

export default App;