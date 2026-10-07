import { initializeApp, getApp, getApps } from '@firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, setPersistence, inMemoryPersistence } from '@firebase/auth';
import { getFirestore } from '@firebase/firestore';
import { getFunctions } from 'firebase/functions';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase app singleton using Modular SDK (v9+)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Export service instances with proper modular initialization
export const auth = getAuth(app);
// In-memory only — a hard refresh or new tab always requires a fresh login.
// Fire-and-forget: resolves near-instantly (no network call), long before a
// user could reach the Login screen and click a sign-in button.
setPersistence(auth, inMemoryPersistence).catch(() => { /* in-memory persistence failure is non-fatal; auth still functions */ });
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const functions = getFunctions(app, 'us-central1');

// Sprint 21: direct Cloud Run fetch replaces httpsCallable SDK
// which was returning 404 in this deployment configuration.
export async function callFunction<T = unknown>(
  name: string,
  data: Record<string, unknown> = {}
): Promise<T> {
  const url = `https://us-central1-adforgev1.cloudfunctions.net/${name}`;
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ data }),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message);
  return json.result as T;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  throw new Error(JSON.stringify(errInfo)); // Structured error — callers receive full context via the thrown message
}

export const loginWithGoogle = async () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return await signInWithPopup(auth, provider);
};