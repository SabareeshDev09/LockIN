import { doc, setDoc } from "firebase/firestore";
import { getFirebaseAuth, isAuthorizedOwner } from "@/lib/firebase/auth";
import { getFirestoreDb } from "@/lib/firebase/firestore";
import { formatFirebaseError } from "@/lib/firebase/errors";
import { stripUndefinedDeep } from "@/lib/firebase/sanitize";

const SYNC_QUEUE_STORAGE_KEY = "lock-in:sync-queue:v1";

export const SYNC_EVENT_NAME = "lock-in:sync-change";

export type SyncTargetKind = "profile" | "dashboard" | "module";

export interface PendingSyncItem {
  opKey: string; // Deterministic key prevents duplicate queued records
  kind: SyncTargetKind;
  moduleKey?: string;
  payload: Record<string, unknown>;
  revision: number; // Monotonic revision protects against overwriting newer edits during flush
  attempts: number;
  lastError?: string;
  queuedAt: string;
}

type SyncQueueMap = Record<string, PendingSyncItem>;

function notifySyncChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME));
}

function readQueue(): SyncQueueMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SYNC_QUEUE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as SyncQueueMap)
      : {};
  } catch {
    return {};
  }
}

function writeQueue(queue: SyncQueueMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SYNC_QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota issues safely
  }
  notifySyncChange();
}

export function getPendingSyncCount(): number {
  return Object.keys(readQueue()).length;
}

export function hasPendingSync(opKey: string): boolean {
  return opKey in readQueue();
}

export function getPendingSyncItems(): PendingSyncItem[] {
  return Object.values(readQueue()).sort((a, b) =>
    a.queuedAt.localeCompare(b.queuedAt)
  );
}

/**
 * Queues a full-document write keyed deterministically by `opKey`.
 * Multiple offline edits to the same profile/dashboard/module coalesce into
 * ONE latest idempotent write so records are never duplicated on reconnect.
 */
export function enqueueSync(
  item: Pick<PendingSyncItem, "opKey" | "kind" | "moduleKey" | "payload"> & {
    lastError?: string;
  }
): PendingSyncItem {
  const queue = readQueue();
  const existing = queue[item.opKey];
  const nextRevision = (existing?.revision ?? 0) + 1;
  const cleanPayload = stripUndefinedDeep(item.payload);

  const entry: PendingSyncItem = {
    opKey: item.opKey,
    kind: item.kind,
    ...(item.moduleKey ? { moduleKey: item.moduleKey } : {}),
    payload: cleanPayload,
    revision: nextRevision,
    attempts: existing?.attempts ?? 0,
    ...(item.lastError ? { lastError: item.lastError } : {}),
    queuedAt: new Date().toISOString(),
  };

  queue[item.opKey] = entry;
  writeQueue(queue);
  return entry;
}

export function markSyncAttemptFailed(opKey: string, expectedRevision: number, errorMessage: string): void {
  const queue = readQueue();
  const existing = queue[opKey];
  if (!existing || existing.revision !== expectedRevision) return;
  queue[opKey] = {
    ...existing,
    attempts: existing.attempts + 1,
    lastError: errorMessage,
  };
  writeQueue(queue);
}

export function removeFromQueue(opKey: string, expectedRevision?: number): boolean {
  const queue = readQueue();
  const existing = queue[opKey];
  if (!existing) return false;
  // Conflict guard: never delete a newer offline edit queued while an older flush was in flight.
  if (expectedRevision !== undefined && existing.revision !== expectedRevision) {
    return false;
  }
  delete queue[opKey];
  writeQueue(queue);
  return true;
}

let flushInFlight = false;

export interface FlushResult {
  flushed: number;
  remaining: number;
  skipped: boolean;
  lastError?: string;
}

export async function flushPendingSyncQueue(): Promise<FlushResult> {
  if (typeof window === "undefined" || !navigator.onLine) {
    return { flushed: 0, remaining: getPendingSyncCount(), skipped: true };
  }
  if (flushInFlight) {
    return { flushed: 0, remaining: getPendingSyncCount(), skipped: true };
  }

  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const user = auth?.currentUser ?? null;

  if (!db || !user || !isAuthorizedOwner(user)) {
    return { flushed: 0, remaining: getPendingSyncCount(), skipped: true };
  }

  const items = getPendingSyncItems();
  if (items.length === 0) {
    return { flushed: 0, remaining: 0, skipped: false };
  }

  flushInFlight = true;
  let flushed = 0;
  let lastError: string | undefined;

  try {
    for (const item of items) {
      const ref =
        item.kind === "profile"
          ? doc(db, "users", user.uid, "profile", "onboarding")
          : item.kind === "dashboard"
          ? doc(db, "users", user.uid, "dashboard", "state")
          : doc(db, "users", user.uid, "modules", item.moduleKey ?? "unknown");

      try {
        // Full-document replace (no merge: true) ensures nested map deletions
        // propagate idempotently without leaving stale orphaned keys in Firestore.
        const sanitizedPayload = stripUndefinedDeep(item.payload);
        await setDoc(ref, sanitizedPayload);
        const removed = removeFromQueue(item.opKey, item.revision);
        if (removed) {
          flushed += 1;
        }
      } catch (err) {
        const message = formatFirebaseError(err);
        lastError = message;
        markSyncAttemptFailed(item.opKey, item.revision, message);
        // Stop on network/permission failure; failed writes remain safely queued.
        break;
      }
    }
  } finally {
    flushInFlight = false;
  }

  return { flushed, remaining: getPendingSyncCount(), skipped: false, lastError };
}

export function isDeviceOnline(): boolean {
  if (typeof window === "undefined") return true;
  return navigator.onLine;
}
