import React, { useEffect, useState } from 'react';
import { useIsLandscape } from './useIsLandscape';

/**
 * PortraitGuard
 * The app is a 375px portrait layout; only the Breadloop theater supports
 * landscape (it sets body[data-theater="on"] while mounted). Anywhere else, a
 * sideways phone gets a "turn upright" overlay instead of a stretched layout.
 */
export const PortraitGuard: React.FC = () => {
  const isLandscape = useIsLandscape();
  const [theaterOn, setTheaterOn] = useState(() => document.body.dataset.theater === 'on');

  // Watch the theater flag so mounting/unmounting the theater updates the guard
  useEffect(() => {
    const observer = new MutationObserver(() => setTheaterOn(document.body.dataset.theater === 'on'));
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-theater'] });
    return () => observer.disconnect();
  }, []);

  if (!isLandscape || theaterOn) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-[#0A0A0F] flex flex-col items-center justify-center gap-3 font-mono text-center px-6" id="portrait-guard">
      <span className="text-4xl">📱</span>
      <span className="text-[#FFD600] text-sm font-black uppercase tracking-widest">Turn your phone upright</span>
      <span className="text-white/75 text-xs">Landscape is for the Breadloop theater only.</span>
    </div>
  );
};
