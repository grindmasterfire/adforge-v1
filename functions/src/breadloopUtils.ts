import * as admin from 'firebase-admin';

export interface SeatEconomics {
  gross: number;    // sponsor revenue per seat (placeholder until SDK S2S live)
  costs: number;    // costs incurred per seat
  net: number;      // gross - costs, floored at 0
  members: number;  // 90% of net — funds the pot
  platform: number; // 10% of net — house share at gate 1
}

/**
 * getSeatEconomics — Waterfall 1 (co-op business model).
 * Gross sponsor revenue minus costs incurred = net profit, split 90/10.
 * The members' 90% funds the Breadloop pot; the acolyte never receives it
 * directly. Config home: config/platform gross_per_seat (legacy
 * pot_per_seat read as gross) and cost_per_seat. Placeholder numbers until
 * AppLovin MAX S2S callbacks write real revenue — math is final, only the
 * source of the gross number changes. No code deploy to retune, just
 * update Firestore.
 */
export async function getSeatEconomics(db: admin.firestore.Firestore): Promise<SeatEconomics> {
  const snap = await db.collection('config').doc('platform').get();
  const data = snap.data() || {};
  const gross = typeof data.gross_per_seat === 'number' ? data.gross_per_seat
    : typeof data.pot_per_seat === 'number' ? data.pot_per_seat : 100;
  const costs = typeof data.cost_per_seat === 'number' ? data.cost_per_seat : 0;
  const net = Math.max(0, Math.floor(gross - costs));
  const members = Math.floor(net * 0.9);
  return { gross, costs, net, members, platform: net - members };
}

/**
 * getWindowId
 * Purpose: Derives the canonical window document ID from any
 * timestamp by flooring to the nearest 10-minute boundary.
 * Format: YYYY-MM-DD-HH-MM (UTC)
 * Canon Reference: Breadloop V2 — global 10-minute window clock.
 */
export const getWindowId = (now: Date): string => {
  const y = now.getUTCFullYear();
  const mo = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const h = String(now.getUTCHours()).padStart(2, '0');
  const m = String(Math.floor(now.getUTCMinutes() / 10) * 10)
    .padStart(2, '0');
  return `${y}-${mo}-${d}-${h}-${m}`;
};
