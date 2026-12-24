import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { getFirebaseAuth, isAuthorizedOwner } from "@/lib/firebase/auth";
import { getFirestoreDb } from "@/lib/firebase/firestore";
import { formatFirebaseError } from "@/lib/firebase/errors";
import { stripUndefinedDeep } from "@/lib/firebase/sanitize";
import {
  enqueueSync,
  hasPendingSync,
  isDeviceOnline,
  removeFromQueue,
} from "@/lib/services/sync-queue";
import type { StorageSource } from "@/types";

export interface ModuleLoadResult<T> {
  data: T;
  source: StorageSource;
  pendingSync?: boolean;
  syncError?: string;
}

function getLocalKey(moduleKey: string): string {
  return `lock-in:module:${moduleKey}:v1`;
}

function readLocal<T extends object>(
  moduleKey: string,
  createEmpty: () => T,
  sanitize: (raw: unknown) => T
): T {
  if (typeof window === "undefined") return createEmpty();
  try {
    const raw = window.localStorage.getItem(getLocalKey(moduleKey));
    if (!raw) return createEmpty();
    return sanitize(JSON.parse(raw) as unknown);
  } catch {
    return createEmpty();
  }
}

export async function loadModuleData<T extends object>(
  moduleKey: string,
  createEmpty: () => T,
  sanitize: (raw: unknown) => T
): Promise<ModuleLoadResult<T>> {
  const opKey = `module:${moduleKey}`;

  // Never overwrite unsynced offline edits with an older cloud document.
  if (hasPendingSync(opKey)) {
    return {
      data: readLocal(moduleKey, createEmpty, sanitize),
      source: "local",
      pendingSync: true,
    };
  }

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;

  if (db && isAuthorizedOwner(currentUser) && currentUser) {
    const ref = doc(db, "users", currentUser.uid, "modules", moduleKey);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const sanitized = sanitize(snap.data());
      writeLocal(moduleKey, sanitized);
      return { data: sanitized, source: "firestore" };
    }
    return { data: createEmpty(), source: "firestore" };
  }

  return {
    data: readLocal(moduleKey, createEmpty, sanitize),
    source: "local",
  };
}

function writeLocal<T>(moduleKey: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getLocalKey(moduleKey), JSON.stringify(data));
  } catch {
    // Gracefully ignore browser storage quota errors so Firestore sync still succeeds
  }
}

export async function saveModuleData<T extends object>(
  moduleKey: string,
  data: T
): Promise<StorageSource> {
  const sanitized = stripUndefinedDeep(data);
  writeLocal(moduleKey, sanitized);

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;
  const opKey = `module:${moduleKey}`;

  if (db && isAuthorizedOwner(currentUser) && currentUser) {
    if (!isDeviceOnline()) {
      enqueueSync({
        opKey,
        kind: "module",
        moduleKey,
        payload: sanitized as Record<string, unknown>,
      });
      return "local";
    }
    try {
      const ref = doc(db, "users", currentUser.uid, "modules", moduleKey);
      // Full-document replace ensures deleted nested map entries (habitLogs, waterLogs, etc.)
      // are actually removed in Cloud Firestore instead of persisting as ghost keys.
      await setDoc(ref, sanitized);
      removeFromQueue(opKey);
      return "firestore";
    } catch (err) {
      const message = formatFirebaseError(err);
      enqueueSync({
        opKey,
        kind: "module",
        moduleKey,
        payload: sanitized as Record<string, unknown>,
        lastError: message,
      });
      throw new Error(`Queued offline (cloud sync failed): ${message}`);
    }
  }

  return "local";
}

export function clearModuleData(moduleKey: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(getLocalKey(moduleKey));
}

export function subscribeModuleData<T extends object>(
  moduleKey: string,
  sanitize: (raw: unknown) => T,
  onData: (result: ModuleLoadResult<T>) => void,
  onError?: (err: unknown) => void
): () => void {
  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const currentUser = auth?.currentUser ?? null;
  const opKey = `module:${moduleKey}`;

  if (!db || !currentUser || !isAuthorizedOwner(currentUser)) {
    return () => {};
  }

  const ref = doc(db, "users", currentUser.uid, "modules", moduleKey);
  return onSnapshot(
    ref,
    (snap) => {
      // Protect queued local edits from being clobbered before reconnect flush completes.
      if (hasPendingSync(opKey)) return;
      if (snap.exists()) {
        const sanitized = sanitize(snap.data());
        writeLocal(moduleKey, sanitized);
        onData({ data: sanitized, source: "firestore" });
      }
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export function uid(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
