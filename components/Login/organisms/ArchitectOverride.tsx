import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBrain } from '../../../logic/brainfile';

/**
 * ARCHITECT_OVERRIDE
 * Sovereign Organism for the secret bypass protocol.
 * Logic: Triple-tap detection (3 clicks / 2000ms).
 */
const ArchitectOverride: React.FC = () => {
  const { loginAsArchitect } = useBrain();
  const [showModal, setShowModal] = useState(false);
  const [code, setCode] = useState('');
  const clickCount = useRef(0);
  const lastClickTime = useRef(0);

  const handleIconClick = () => {
    const now = Date.now();
    if (now - lastClickTime.current < 2000) {
      clickCount.current += 1;
    } else {
      clickCount.current = 1;
    }
    lastClickTime.current = now;

    if (clickCount.current >= 3) {
      setShowModal(true);
      clickCount.current = 0;
    }
  };

  const executeOverride = () => {
    if (code === 'pass') {
      loginAsArchitect();
    } else {
      setCode('');
      setShowModal(false);
    }
  };

  return (
    <div className="flex flex-col items-center font-mono">
      {/* TRIGGER SIGIL */}
      <span 
        className="text-6xl mb-4 block animate-pulse cursor-pointer select-none" 
        onClick={handleIconClick}
      >
        🔥
      </span>

      {/* OVERRIDE MODAL */}
      {showModal && createPortal(
        <div className="fixed inset-0 z-[9999] bg-black flex items-center justify-center p-6">
          <div className="bg-[#101014] border-2 border-[#FFD600] p-6 w-full max-w-sm flex flex-col gap-4 shadow-[0_0_100px_rgba(255,214,0,0.2)] animate-in zoom-in-95 duration-200">
            <h2 className="text-white font-black uppercase text-[10px] tracking-[0.4em] text-center leading-loose">
              ARCHITECT OVERRIDE DETECTED. ENTER ACCESS CODE.
            </h2>
            
            <input 
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="bg-black border border-[#FFD600]/30 w-full p-4 text-[#FFD600] font-mono text-center text-sm uppercase outline-none focus:border-[#FFD600] shadow-inner"
              placeholder="ACCESS CODE"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && executeOverride()}
            />

            <button 
              onClick={executeOverride}
              className="w-full bg-[#FFD600] text-black py-5 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-white transition-all shadow-[0_0_30px_rgba(255,214,0,0.1)] active:scale-95 border-b-4 border-[#B8860B]"
            >
              EXECUTE OVERRIDE
            </button>
            
            <button 
              onClick={() => setShowModal(false)}
              className="text-[8px] text-white/20 uppercase tracking-widest hover:text-white transition-colors"
            >
              ABORT OVERRIDE
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ArchitectOverride;