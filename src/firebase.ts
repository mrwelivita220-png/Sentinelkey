import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { AccountRecord, ActivityEvent, BreachAccountStatus } from './types/security';
import {
  FIRESTORE_BATCH_DELETE_LIMIT,
  MAX_ACCOUNTS,
  MAX_ACTIVITY_FETCH,
} from './utils/constants';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Configure supported session persistence cleanly
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence errors in restricted browsing contexts
});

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
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connection check catching offline configuration issues
export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function mapAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 8 characters recommended).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect. Please check your details and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in window was closed before completing.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled yet in the Firebase Console. You can enable it under Authentication > Sign-in method, or use Google Sign-In.';
    case 'auth/requires-recent-login':
      return 'For your security, please sign out and sign back in before deleting your account.';
    default:
      return 'Authentication could not be completed right now. Please try again.';
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function registerWithEmail(fullName: string, email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const safeName = fullName.trim().slice(0, 80);
  if (safeName) {
    await updateProfile(cred.user, { displayName: safeName });
  }
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function signInWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function resendVerificationEmail(user: User) {
  await sendEmailVerification(user);
}

export async function requestPasswordReset(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function updateUserDisplayName(user: User, displayName: string) {
  const safeName = displayName.trim().slice(0, 80);
  if (!safeName) return;
  await updateProfile(user, { displayName: safeName });
  const ref = doc(db, 'users', user.uid);
  try {
    await updateDoc(ref, {
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
  }
}

export async function signOutUser() {
  return signOut(auth);
}

function sanitizeDocId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned || `doc-${Date.now()}`;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  onboardingCompleted: boolean;
  isNewProfile: boolean;
}

export async function ensureUserProfile(
  uid: string,
  displayName: string | null
): Promise<UserProfileRecord> {
  const path = `users/${uid}`;
  const safeName = (displayName || 'SentinelKey User').trim().slice(0, 80) || 'SentinelKey User';
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: safeName,
        onboardingCompleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid,
        displayName: safeName,
        onboardingCompleted: false,
        isNewProfile: true,
      };
    }
    const data = snap.data();
    return {
      uid,
      displayName: typeof data.displayName === 'string' ? data.displayName : safeName,
      onboardingCompleted: Boolean(data.onboardingCompleted),
      isNewProfile: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markOnboardingCompleted(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      onboardingCompleted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

const VALID_BREACH_STATUS = new Set<BreachAccountStatus>([
  'Unchecked',
  'No match found',
  'Compromised',
  'Check unavailable',
]);

function toCloudAccountPayload(account: AccountRecord, uid: string, isCreate: boolean) {
  const mfaEnabled = Boolean(account.mfaEnabled);
  const mfaMethod =
    mfaEnabled && account.mfaMethod !== 'None'
      ? account.mfaMethod
      : mfaEnabled
        ? 'Authenticator App'
        : 'None';

  const base: Record<string, unknown> = {
    ownerId: uid,
    alias: account.alias.trim().slice(0, 60) || 'Account',
    category: account.category,
    criticality: account.criticality,
    passwordStatus: account.passwordStatus,
    mfaEnabled,
    mfaMethod,
    recoveryReviewed: Boolean(account.recoveryReviewed),
    unknownDevicesReviewed: Boolean(account.unknownDevicesReviewed),
    suspiciousActivity: Boolean(account.suspiciousActivity),
    activeSessionsReviewed: Boolean(account.activeSessionsReviewed),
    updatedAt: serverTimestamp(),
  };

  if (account.breachStatus && VALID_BREACH_STATUS.has(account.breachStatus)) {
    base.breachStatus = account.breachStatus;
  }
  if (typeof account.breachCheckedAt === 'string' && account.breachCheckedAt.length <= 40) {
    base.breachCheckedAt = account.breachCheckedAt;
  }

  if (isCreate) {
    return { ...base, createdAt: serverTimestamp() };
  }
  return base;
}

export function subscribeUserAccounts(
  uid: string,
  onData: (accounts: AccountRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/accounts`;
  const q = query(
    collection(db, 'users', uid, 'accounts'),
    where('ownerId', '==', uid),
    limit(MAX_ACCOUNTS)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AccountRecord[] = snapshot.docs.map((snap) => {
        const d = snap.data();
        const updatedAt =
          d.updatedAt && typeof d.updatedAt.toDate === 'function'
            ? d.updatedAt.toDate().toISOString()
            : new Date().toISOString();
        const breachStatus =
          typeof d.breachStatus === 'string' &&
          VALID_BREACH_STATUS.has(d.breachStatus as BreachAccountStatus)
            ? (d.breachStatus as BreachAccountStatus)
            : undefined;
        const breachCheckedAt =
          typeof d.breachCheckedAt === 'string' && d.breachCheckedAt.length <= 40
            ? d.breachCheckedAt
            : undefined;
        return {
          id: snap.id,
          alias: String(d.alias || 'Account'),
          category: d.category,
          criticality: d.criticality,
          passwordStatus: d.passwordStatus,
          ...(breachStatus ? { breachStatus } : {}),
          ...(breachCheckedAt ? { breachCheckedAt } : {}),
          mfaEnabled: Boolean(d.mfaEnabled),
          mfaMethod: d.mfaEnabled ? d.mfaMethod : 'None',
          recoveryReviewed: Boolean(d.recoveryReviewed),
          unknownDevicesReviewed: Boolean(d.unknownDevicesReviewed),
          suspiciousActivity: Boolean(d.suspiciousActivity),
          activeSessionsReviewed: Boolean(d.activeSessionsReviewed),
          updatedAt,
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeUserActivity(
  uid: string,
  onData: (events: ActivityEvent[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/activity`;
  const q = query(
    collection(db, 'users', uid, 'activity'),
    where('ownerId', '==', uid),
    limit(MAX_ACTIVITY_FETCH)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const events: ActivityEvent[] = snapshot.docs
        .map((snap) => {
          const d = snap.data();
          const timestamp =
            d.createdAt && typeof d.createdAt.toDate === 'function'
              ? d.createdAt.toDate().toISOString()
              : new Date().toISOString();
          return {
            id: snap.id,
            timestamp,
            action: String(d.action || 'Activity'),
            detail: String(d.detail || ''),
            type: (d.type === 'improved' || d.type === 'warning' || d.type === 'scenario'
              ? d.type
              : 'info') as ActivityEvent['type'],
          };
        })
        .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
      onData(events);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function saveCloudAccount(
  uid: string,
  account: AccountRecord,
  isNew: boolean
): Promise<void> {
  const docId = sanitizeDocId(account.id);
  const path = `users/${uid}/accounts/${docId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'accounts', docId), toCloudAccountPayload(account, uid, true));
    } else {
      const payload = toCloudAccountPayload(account, uid, false);
      const { ownerId: _ignored, ...updateFields } = payload;
      await updateDoc(doc(db, 'users', uid, 'accounts', docId), updateFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudAccount(uid: string, accountId: string): Promise<void> {
  const docId = sanitizeDocId(accountId);
  const path = `users/${uid}/accounts/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'accounts', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function pushCloudActivity(
  uid: string,
  action: string,
  detail: string,
  type: ActivityEvent['type']
): Promise<void> {
  const eventId = `evt-${Date.now()}`;
  const path = `users/${uid}/activity/${eventId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'activity', eventId), {
      ownerId: uid,
      action: action.trim().slice(0, 80) || 'Activity',
      detail: detail.trim().slice(0, 220),
      type,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Deletes every document in a user-owned subcollection using looped paginated
 * Firestore batches. Handles > 40, 100+, and arbitrary document counts cleanly
 * and is safe to retry if interrupted by a transient network error.
 */
async function deleteSubcollectionCompletely(
  uid: string,
  subcollectionName: 'accounts' | 'activity'
): Promise<number> {
  const colPath = `users/${uid}/${subcollectionName}`;
  let deletedCount = 0;

  while (true) {
    const snap = await getDocs(
      query(
        collection(db, 'users', uid, subcollectionName),
        where('ownerId', '==', uid),
        limit(FIRESTORE_BATCH_DELETE_LIMIT)
      )
    );
    if (snap.empty) {
      break;
    }
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    deletedCount += snap.docs.length;
    if (snap.docs.length < FIRESTORE_BATCH_DELETE_LIMIT) {
      break;
    }
  }

  // Final verification read ensures no orphaned records remain before returning.
  const verifySnap = await getDocs(
    query(collection(db, 'users', uid, subcollectionName), where('ownerId', '==', uid), limit(1))
  );
  if (!verifySnap.empty) {
    throw new Error(`INCOMPLETE_DELETE:${colPath}`);
  }

  return deletedCount;
}

export async function replaceCloudAccountsBatch(
  uid: string,
  accounts: AccountRecord[]
): Promise<void> {
  const path = `users/${uid}/accounts`;
  try {
    // Remove all existing account docs safely (no 40-doc cap)
    await deleteSubcollectionCompletely(uid, 'accounts');

    // Enforce MAX_ACCOUNTS consistently and write in chunks safely under Firestore 500-op batch limit
    const bounded = accounts.slice(0, MAX_ACCOUNTS);
    for (let offset = 0; offset < bounded.length; offset += FIRESTORE_BATCH_DELETE_LIMIT) {
      const chunk = bounded.slice(offset, offset + FIRESTORE_BATCH_DELETE_LIMIT);
      const batch = writeBatch(db);
      chunk.forEach((acc, idx) => {
        const safeId = sanitizeDocId(acc.id || `acc-${Date.now()}-${offset + idx}`);
        const ref = doc(db, 'users', uid, 'accounts', safeId);
        batch.set(ref, toCloudAccountPayload(acc, uid, true));
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ClearCloudDataResult {
  deletedAccounts: number;
  deletedActivity: number;
}

export async function clearAllCloudData(uid: string): Promise<ClearCloudDataResult> {
  const path = `users/${uid}`;
  try {
    const [deletedAccounts, deletedActivity] = await Promise.all([
      deleteSubcollectionCompletely(uid, 'accounts'),
      deleteSubcollectionCompletely(uid, 'activity'),
    ]);
    return { deletedAccounts, deletedActivity };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Deletes all user-owned Firestore records (looped across all pages, verified empty),
 * removes the root profile document, and ONLY THEN deletes the Firebase Auth account.
 * Safe to retry if interrupted mid-way or if auth/requires-recent-login occurs.
 */
export async function deleteAccountAndAllData(user: User): Promise<ClearCloudDataResult> {
  const uid = user.uid;
  const counts = await clearAllCloudData(uid);
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
  await deleteUser(user);
  return counts;
}
