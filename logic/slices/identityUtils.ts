import { callFunction } from '../firebase';

/**
 * updateAliasAction
 * Purpose: Routes alias changes through the server-side updateAlias Cloud
 * Function (uniqueness + 30-day cooldown gates). Deliberately does NOT catch
 * errors here — WalletAndProfile.tsx needs the rejection to surface a visible
 * UI message, unlike this file's other actions which log-and-swallow.
 */
export async function updateAliasAction(newAlias: string): Promise<void> {
  await callFunction('updateAlias', { alias: newAlias });
}
