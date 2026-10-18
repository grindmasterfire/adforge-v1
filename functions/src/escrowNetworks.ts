import * as admin from 'firebase-admin';

/**
 * Escrow holds sponsor-funded coins until the sponsor actually pays AdForge.
 * Each escrow ledger type belongs to one sponsor network. The operator records
 * a network's payment in sponsor_settlements/{network}.paid_through (Firebase
 * console only — rules deny every client), and only escrow earned on or before
 * that moment can bank. Raffle wins are not sponsor money and never use escrow.
 */
export const ESCROW_TYPE_NETWORK: Record<string, string> = {
  ADGEM_OFFERWALL: 'ADGEM',
  BREADLOOP_WIN: 'BREADLOOP'
};

// Only offerwall production becomes power. Breadloop wins are raffle draws:
// sponsor money (so they wait in escrow) but luck, so they never add power.
export const POWER_TYPES = new Set(['ADGEM_OFFERWALL']);

/** paid_through millis per network; a network with no record has paid nothing yet. */
export async function loadPaidThrough(db: admin.firestore.Firestore): Promise<Record<string, number>> {
  const networks = Array.from(new Set(Object.values(ESCROW_TYPE_NETWORK)));
  const snaps = await db.getAll(...networks.map(n => db.collection('sponsor_settlements').doc(n)));
  const out: Record<string, number> = {};
  snaps.forEach((s, i) => {
    const t = s.data()?.paid_through;
    out[networks[i]] = typeof t?.toMillis === 'function' ? t.toMillis() : 0;
  });
  return out;
}
