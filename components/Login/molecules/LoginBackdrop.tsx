import React from 'react';

/**
 * LOGIN_BACKDROP_MOLECULE
 * Visual chassis for the terminal entrance.
 * Protocol: Deep Ember Gradient + Motif Layer.
 */
const LoginBackdrop: React.FC = () => {
  return (
    <>
      {/* MOTIF LAYER */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-80 scale-110 blur-sm pointer-events-none"
        style={{ backgroundImage: "url('/assets/raffle_cult_motif.png')" }}
      />
      {/* THERMAL OVERLAY */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#800000] via-black/40 to-black/80 z-0 pointer-events-none"></div>
    </>
  );
};

export default LoginBackdrop;