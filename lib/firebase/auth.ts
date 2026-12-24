import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from "firebase/auth";
import { getFirebaseApp, getOwnerUid } from "./config";

let persistenceInitialized = false;

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;

  const auth = getAuth(app);
  if (!persistenceInitialized && typeof window !== "undefined") {
    persistenceInitialized = true;
    void setPersistence(auth, browserLocalPersistence).catch(() => {
      // Browser may block IndexedDB in strict private mode; Firebase falls back automatically.
    });
  }
  return auth;
}

export function isAuthorizedOwner(user: User | null): boolean {
  if (!user) return false;
  const ownerUid = getOwnerUid();
  // When NEXT_PUBLIC_OWNER_UID is configured, strictly require exact UID match.
  if (ownerUid) {
    return user.uid === ownerUid;
  }
  // Bootstrap mode (before owner UID is pinned in .env.local): allow the signed-in account
  // only so the user can copy their UID and immediately lock the app + Firestore rules to it.
  return true;
}

export async function signInOwner(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured. Add environment variables in .env.local.");
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const ownerUid = getOwnerUid();

  if (ownerUid && credential.user.uid !== ownerUid) {
    await firebaseSignOut(auth);
    throw new Error(
      "Access denied. This private LOCK IN instance only accepts the configured owner account."
    );
  }

  return credential.user;
}

export async function registerOwner(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured. Add environment variables in .env.local.");
  }

  const ownerUid = getOwnerUid();
  if (ownerUid) {
    throw new Error(
      "Access denied. Registration is locked because this private instance already has an owner UID."
    );
  }

  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  return credential.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error("Firebase is not configured. Add environment variables in .env.local.");
  }

  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutOwner(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await firebaseSignOut(auth);
}

export async function reauthenticateCurrentUser(currentPassword: string): Promise<User> {
  const auth = getFirebaseAuth();
  const user = auth?.currentUser ?? null;
  if (!user || !user.email) {
    throw new Error("No authenticated email account found.");
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  return user;
}

export async function deleteAuthenticatedUser(user: User): Promise<void> {
  await deleteUser(user);
}

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
