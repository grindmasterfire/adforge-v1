/**
 * getWindowId
 * Breadloop windows open on fixed 10-minute UTC boundaries (:00, :10, :20 ...).
 * Mirrors functions/src/breadloopUtils.ts getWindowId so client and server
 * always agree on which window a timestamp belongs to.
 */
export const getWindowId = (now: Date): string => {
  const y = now.getUTCFullYear();
  const mo = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const h = String(now.getUTCHours()).padStart(2, '0');
  const m = String(Math.floor(now.getUTCMinutes() / 10) * 10).padStart(2, '0');
  return `${y}-${mo}-${d}-${h}-${m}`;
};
