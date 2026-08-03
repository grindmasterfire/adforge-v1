/* ATOMIC_V1.3_THERMAL_EXPANSION_ENFORCED */
import React from 'react';

/**
 * ATMOSPHERE_ATOM - THERMAL DISPLACEMENT CALIBRATION
 * Role: Sovereign foundation layer for the AdForge terminal.
 * Physics: Elliptical Weighted Fire Gradient for maximum vertical spread.
 */
const Atmosphere: React.FC = () => {
  return (
    <div className="fixed inset-0 z-[-1] bg-[#101014] pointer-events-none select-none overflow-hidden">
      {/* THE ELLIPTICAL HEAT SOLDER - Flat Deep Black — Sprint 12 Day 2 */}
      <div 
        className="absolute inset-0 bg-[#101014] origin-bottom"
      />
      
      {/* INDUSTRIAL OVERLAY: NOISE & SCANLINES (40% OPACITY) */}
      <div 
        className="absolute inset-0 opacity-40 mix-blend-soft-light" 
        style={{
          backgroundImage: `
            linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.2) 50%), 
            url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")
          `,
          backgroundSize: '100% 4px, 200px 200px'
        }}
      />

      <style>{`
        @keyframes flicker {
          0% { transform: scale(1); opacity: 0.92; }
          50% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(0.92); opacity: 0.96; }
        }
        .animate-flicker {
          animation: flicker 12s infinite alternate ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default Atmosphere;