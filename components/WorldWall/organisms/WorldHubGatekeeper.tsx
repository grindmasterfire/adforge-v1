import React, { useState, useRef } from 'react';

interface GatekeeperProps {
  onAccept: () => void;
  onExit: () => void;
}

/**
 * WORLD_HUB_GATEKEEPER
 * Enforces the high-friction Social Contract protocol.
 * Logic: Verbatim Contract Enforcement with scroll-to-bottom detection.
 */
const WorldHubGatekeeper: React.FC<GatekeeperProps> = ({ onAccept, onExit }) => {
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (scrollRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
      // 40px buffer for reliable threshold crossing
      if (scrollTop + clientHeight >= scrollHeight - 40) {
        setScrolledToBottom(true);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[5000] bg-black flex items-center justify-center p-4 font-mono select-none">
      <div className="bg-[#101014] border border-[#D32F2F] w-full max-w-2xl max-h-[90vh] rounded-[12px] overflow-hidden flex flex-col shadow-[0_0_120px_rgba(211,47,47,0.35)] animate-in zoom-in-95 duration-300"> {/* Max height constraint added — Sprint 12 Day 2 */}
        
        <header className="bg-[#D32F2F] p-8 text-center shrink-0 border-b-4 border-black/20">
          <h2 className="text-2xl font-black text-black uppercase tracking-[0.5em]">WORLD HUB SOCIAL CONTRACT</h2>
        </header>
        
        <div 
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-10 space-y-12 text-[11px] leading-relaxed [&::-webkit-scrollbar]:hidden scrollbar-none bg-black/40"
          style={{ maxHeight: '60vh', scrollbarWidth: 'none' }}
        >
          {/* SECTION 1: PII SHIELD */}
          <section className="space-y-4">
            <h3 className="text-[#FFD600] font-black uppercase tracking-widest text-sm">1. PII SHIELD - IDENTITY PROTECTION</h3>
            <p className="text-white/70 italic leading-loose">
              "NO REAL NAMES, PHYSICAL LOCATIONS, AGES, SCHOOLS, WORKPLACES, OR EXTERNAL HANDLES. NO SOCIAL MEDIA LINKS (INSTAGRAM, TWITTER, TIKTOK, DISCORD). NO FINANCIAL HANDLES (VENMO, CASHAPP, PAYPAL, ZELLE). NO 'MEET ME HERE' HOTLINKS (ROBLOX ROOMS, MINECRAFT SERVERS, PRIVATE DISCORDS). YOUR IDENTITY IS YOUR ACCOUNT—PERMANENT AND NON-TRANSFERABLE. VERIFIED WEB LINKS (NEWS, ARTICLES, DOCUMENTATION) ARE PERMITTED. AI FILTRATION IS ACTIVE AND NON-NEGOTIABLE."
            </p>
          </section>

          {/* SECTION 2: CO-OP STANDARDS */}
          <section className="space-y-4">
            <h3 className="text-[#D32F2F] font-black uppercase tracking-widest text-sm">2. CO-OP STANDARDS - ZERO TOLERANCE</h3>
            <p className="text-white/70 italic leading-loose font-bold">
              "ADFORGE IS A PRODUCTION CO-OP BUILT ON TRUST AND CONTRIBUTION. SABOTAGE, STALKING, SOCIAL ENGINEERING, SCAMMING, DOXXING, OR COORDINATED HARASSMENT RESULTS IN IMMEDIATE AND PERMANENT ID TERMINATION. NO WARNINGS. NO APPEALS. PREDATORY BEHAVIOR IS REPORTED TO AUTHORITIES. ADFORGE 100% COOPERATES WITH THE AUTHORITIES. DON’T MAKE GEMBOT FILE A POLICE REPORT BECAUSE HE WILL. THE RAFFLE CULT OVER WEIRDO’S FEELINGS ANY DAY OF THE WEEK!"
            </p>
          </section>

          {/* SECTION 3: RESILIENCE LAW */}
          <section className="space-y-4">
            <h3 className="text-[#FFD600] font-black uppercase tracking-widest text-sm">3. RESILIENCE LAW - FRICTION ZONES</h3>
            <p className="text-white/70 italic leading-loose">
              "FRICTION IS PERMITTED IN DESIGNATED SECTORS (/DEBATE/, /ROASTING/, /DISCOURSE/). ENTER WITH RESILIENCE—EXPECT PUSHBACK, EXPECT HEAT. SOCIAL SCARRING IS PERMANENT. BLOCK FUNCTIONS EXIST FOR A REASON. IF YOU CAN'T HANDLE THE TEMPERATURE, STAY OUT OF THE KITCHEN. VULNERABILITY IS NOT A SHIELD AGAINST CONSEQUENCES."
            </p>
          </section>

          {/* ACKNOWLEDGMENT NODE */}
          <div className="pt-10 border-t border-white/5 flex flex-col gap-6 items-center text-center">
            <div className="bg-black/60 p-6 border border-[#FFD600]/20 rounded-[8px]">
              <span className="text-[9px] text-[#FFD600] font-black uppercase tracking-[0.3em] block mb-3">ACKNOWLEDGMENT REQUIRED:</span>
              <p className="text-[10px] font-black text-white uppercase tracking-widest leading-relaxed">
                "I UNDERSTAND THAT VIOLATIONS RESULT IN PERMANENT ACCOUNT TERMINATION. I WILL NOT SHARE PERSONAL INFORMATION OR ATTEMPT TO MOVE CONVERSATIONS OFF-PLATFORM. I ACCEPT RESPONSIBILITY FOR MY PRESENCE IN FRICTION ZONES."
              </p>
            </div>
            {/* Terminal status label removed — Sprint 12 Day 2 */}
          </div>
        </div>

        <footer className="p-8 bg-[#0a0a0c] border-t border-white/5 flex flex-col gap-4">
          <button 
            onClick={onExit} 
            className="px-6 py-4 text-white/40 hover:text-[#D32F2F] font-black uppercase text-xs tracking-widest transition-colors"
          >
            ← EXIT WORLDWALL
          </button>
          <button 
            onClick={onAccept} 
            disabled={!scrolledToBottom} 
            className={`flex-1 py-5 rounded-[12px] font-black uppercase text-xs tracking-[0.4em] transition-all shadow-2xl ${
              scrolledToBottom 
              ? 'bg-[#FF5E00] text-white hover:bg-orange-600 border-b-4 border-orange-900 active:scale-95' 
              : 'bg-white/5 text-white/10 border border-white/10 cursor-not-allowed opacity-50'
            }`}
          >
            ✓ ACCEPT CONTRACT
          </button>
        </footer>
      </div>
    </div>
  );
};

export default WorldHubGatekeeper;