import { useEffect, useState } from 'react';

/**
 * useIsLandscape
 * True while the phone is held sideways. JS orientation check (not a CSS
 * breakpoint) — the app stays a 375px portrait layout; only the Breadloop
 * theater uses landscape, everything else asks the user to turn back upright.
 */
export function useIsLandscape(): boolean {
  const query = '(orientation: landscape)';
  const [isLandscape, setIsLandscape] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia(query).matches
  );

  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setIsLandscape(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isLandscape;
}
