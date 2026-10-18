import { callFunction } from './firebase';

/**
 * runServerAction
 * Calls a Cloud Function and, if the server refuses (rank, cap, cooldown...),
 * tells the member why instead of failing silently. Returns true on success.
 */
export async function runServerAction(name: string, data: Record<string, unknown>): Promise<boolean> {
  try {
    await callFunction(name, data);
    return true;
  } catch (err: any) {
    window.alert(err?.message || 'That action was refused. Please try again.');
    return false;
  }
}
