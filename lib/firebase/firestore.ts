import {
  deleteField,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type FieldValue,
  type Firestore,
} from "firebase/firestore";
import { getFirebaseApp } from "./config";

let cachedDb: Firestore | null = null;

export function getFirestoreDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;

  if (cachedDb) return cachedDb;

  if (typeof window !== "undefined") {
    try {
      cachedDb = initializeFirestore(app, {
        ignoreUndefinedProperties: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
      return cachedDb;
    } catch {
      // Fallback if already initialized (e.g., HMR) or IndexedDB unavailable.
    }
  }

  cachedDb = getFirestore(app);
  return cachedDb;
}

export function getOwnerDocPath(uid: string, collectionName: string, docId: string): string {
  return `users/${uid}/${collectionName}/${docId}`;
}

/**
 * Builds an explicit dot-notation patch using Firestore `deleteField()` for
 * targeted deletion of nested map keys without touching unrelated fields.
 */
export function buildNestedDeleteFields(
  mapFieldName: string,
  keysToDelete: ReadonlyArray<string>
): Record<string, FieldValue> {
  const patch: Record<string, FieldValue> = {};
  for (const key of keysToDelete) {
    if (key.length > 0 && !key.includes(".")) {
      patch[`${mapFieldName}.${key}`] = deleteField();
    }
  }
  return patch;
}

export const OWNER_MODULE_KEYS = [
  "body",
  "mind",
  "academics",
  "career",
  "english",
  "finance",
  "progress",
  "reminders",
  "routines",
] as const;

export type OwnerModuleKey = (typeof OWNER_MODULE_KEYS)[number];
