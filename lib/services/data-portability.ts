import { doc, getDoc } from "firebase/firestore";
import { getFirebaseAuth, isAuthorizedOwner } from "@/lib/firebase/auth";
import { getFirestoreDb, OWNER_MODULE_KEYS } from "@/lib/firebase/firestore";

const LOCAL_STORAGE_PREFIX = "lock-in:";

export interface LockInExportBundle {
  app: "LOCK IN";
  schemaVersion: 1;
  exportedAt: string;
  source: "firestore" | "local";
  ownerUid: string | null;
  data: {
    profile: unknown;
    dashboard: unknown;
    modules: Record<string, unknown>;
  };
}

function readJsonFromLocalStorage(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function buildExportBundle(): Promise<LockInExportBundle> {
  const auth = getFirebaseAuth();
  const db = getFirestoreDb();
  const user = auth?.currentUser ?? null;

  if (db && user && isAuthorizedOwner(user)) {
    const profileSnap = await getDoc(doc(db, "users", user.uid, "profile", "onboarding"));
    const dashboardSnap = await getDoc(doc(db, "users", user.uid, "dashboard", "state"));

    const modules: Record<string, unknown> = {};
    for (const key of OWNER_MODULE_KEYS) {
      const snap = await getDoc(doc(db, "users", user.uid, "modules", key));
      modules[key] = snap.exists() ? snap.data() : readJsonFromLocalStorage(`lock-in:module:${key}:v1`);
    }

    return {
      app: "LOCK IN",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      source: "firestore",
      ownerUid: user.uid,
      data: {
        profile: profileSnap.exists()
          ? profileSnap.data()
          : readJsonFromLocalStorage("lock-in:profile:v1"),
        dashboard: dashboardSnap.exists()
          ? dashboardSnap.data()
          : readJsonFromLocalStorage("lock-in:dashboard:v1"),
        modules,
      },
    };
  }

  const modules: Record<string, unknown> = {};
  for (const key of OWNER_MODULE_KEYS) {
    modules[key] = readJsonFromLocalStorage(`lock-in:module:${key}:v1`);
  }

  return {
    app: "LOCK IN",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    source: "local",
    ownerUid: null,
    data: {
      profile: readJsonFromLocalStorage("lock-in:profile:v1"),
      dashboard: readJsonFromLocalStorage("lock-in:dashboard:v1"),
      modules,
    },
  };
}

export function triggerJsonDownload(bundle: LockInExportBundle): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `lock-in-export-${dateStamp}.json`;
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return filename;
}

export function clearAllLocalLockInData(): void {
  if (typeof window === "undefined") return;
  const keysToRemove: string[] = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (key && key.startsWith(LOCAL_STORAGE_PREFIX)) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((key) => window.localStorage.removeItem(key));
}
